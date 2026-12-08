#!/usr/bin/env node
/**
 * Feishu Bitable -> data/site-data.json Sync Engine
 * - Mode 1 (Live Feishu API): When FEISHU_APP_ID, FEISHU_APP_SECRET & FEISHU_BITABLE_APP_TOKEN are configured.
 * - Mode 2 (Local CSV / --from-csv): Reads feishu-templates/*.csv (identical schema to Feishu Bitable).
 * Zero external npm dependencies (Native Node 20/24 ESM).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const OUT_FILE = path.join(DATA_DIR, 'site-data.json');
const CSV_DIR = path.join(ROOT, 'feishu-templates');

// Load .env if present (zero-dependency)
function loadDotEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (process.env[k] === undefined || process.env[k] === '') {
      process.env[k] = v;
    }
  }
}

// RFC-4180 CSV parser (handles quoted commas & escaped quotes)
function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      continue;
    } else if (ch === '\n') {
      row.push(cell);
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    if (row.some((c) => c.trim() !== '')) rows.push(row);
  }
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((cols, rowIdx) => {
    if (cols.length !== headers.length) {
      throw new Error(
        `CSV column mismatch at row ${rowIdx + 2}: expected ${headers.length} columns (${headers.join(', ')}), got ${cols.length}. Ensure fields with commas are wrapped in double quotes.`
      );
    }
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = (cols[idx] ?? '').trim();
    });
    return obj;
  });
}

// Normalize Feishu Bitable field values (text, array of text segments, select, numbers)
function normFeishuVal(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) {
    return val
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object' && 'text' in item) return item.text;
        return '';
      })
      .join('')
      .trim();
  }
  if (typeof val === 'object' && 'text' in val) return String(val.text).trim();
  if (typeof val === 'object' && 'link' in val) return String(val.link).trim();
  return String(val).trim();
}

async function getFeishuToken(appId, appSecret) {
  const res = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ app_id: appId, app_secret: appSecret })
  });
  const json = await res.json();
  if (json.code !== 0 || !json.tenant_access_token) {
    throw new Error(`Feishu auth failed: ${json.msg || JSON.stringify(json)}`);
  }
  return json.tenant_access_token;
}

async function fetchFeishuTable(token, appToken, tableId) {
  const items = [];
  let pageToken = '';
  while (true) {
    const url = new URL(`https://open.feishu.cn/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/records`);
    url.searchParams.set('page_size', '500');
    if (pageToken) url.searchParams.set('page_token', pageToken);
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const json = await res.json();
    if (json.code !== 0) {
      throw new Error(`Feishu table ${tableId} fetch failed: ${json.msg || JSON.stringify(json)}`);
    }
    const batch = json.data?.items || [];
    for (const rec of batch) {
      const normalized = {};
      for (const [k, v] of Object.entries(rec.fields || {})) {
        // Security: never pull any internal price column from Feishu
        if (/price|价格|单价|成本|rmb/i.test(k)) continue;
        normalized[k.trim()] = normFeishuVal(v);
      }
      items.push(normalized);
    }
    if (!json.data?.has_more || !json.data?.page_token) break;
    pageToken = json.data.page_token;
  }
  return items;
}

function isPublished(status) {
  const s = (status || '上架').trim().toLowerCase();
  return !['下架', 'hidden', 'inactive', 'off', 'draft', '0', 'false'].includes(s);
}

function sanitizeNoPrice(str) {
  const s = String(str ?? '');
  if (s.includes('¥')) {
    throw new Error(`Security guard triggered: forbidden currency symbol "¥" found in public data: ${s}`);
  }
  return s;
}

function normalizeDataset({ configRows, categoryRows, productRows, faqRows, source }) {
  const config = {};
  for (const r of configRows) {
    if (!r.key) continue;
    config[r.key] = {
      en: sanitizeNoPrice(r.value_en || ''),
      zh: sanitizeNoPrice(r.value_zh || r.value_en || '')
    };
  }

  // Env var overrides for quick ops if config cell left empty
  const rawWa = (config.whatsapp_number?.en || process.env.WHATSAPP_FALLBACK_NUMBER || '').replace(/[^\d]/g, '');
  config.whatsapp_number = { en: rawWa, zh: rawWa };

  if (process.env.INQUIRY_TO_EMAIL && (!config.inquiry_email?.en || config.inquiry_email.en.includes('['))) {
    config.inquiry_email = { en: process.env.INQUIRY_TO_EMAIL, zh: process.env.INQUIRY_TO_EMAIL };
  }
  if (process.env.SITE_URL && (!config.site_url?.en || config.site_url.en.includes('YOUR-DOMAIN'))) {
    const cleanUrl = process.env.SITE_URL.replace(/\/+$/, '');
    config.site_url = { en: cleanUrl, zh: cleanUrl };
  }

  const products = productRows
    .filter((p) => p.sku_code && isPublished(p.status))
    .map((p) => ({
      sort: Number(p.sort) || 999,
      category_slug: sanitizeNoPrice(p.category_slug),
      sku_code: sanitizeNoPrice(p.sku_code),
      name_en: sanitizeNoPrice(p.name_en),
      name_zh: sanitizeNoPrice(p.name_zh),
      gsm: sanitizeNoPrice(p.gsm),
      sizes: sanitizeNoPrice(p.sizes),
      sheets_per_pack: sanitizeNoPrice(p.sheets_per_pack),
      packs_per_carton: sanitizeNoPrice(p.packs_per_carton),
      moq_en: sanitizeNoPrice(p.moq_en || 'Inquiry for MOQ'),
      moq_zh: sanitizeNoPrice(p.moq_zh || '询盘确认'),
      features_en: sanitizeNoPrice(p.features_en),
      features_zh: sanitizeNoPrice(p.features_zh || p.features_en)
    }))
    .sort((a, b) => a.sort - b.sort);

  const categories = categoryRows
    .filter((c) => c.slug)
    .map((c) => {
      const catSkus = products.filter((p) => p.category_slug === c.slug);
      return {
        sort: Number(c.sort) || 99,
        slug: sanitizeNoPrice(c.slug),
        tab_key: sanitizeNoPrice(c.tab_key || c.slug),
        name_en: sanitizeNoPrice(c.name_en),
        name_zh: sanitizeNoPrice(c.name_zh),
        tab_en: sanitizeNoPrice(c.tab_en || c.name_en),
        tab_zh: sanitizeNoPrice(c.tab_zh || c.name_zh),
        gsm_range: sanitizeNoPrice(c.gsm_range),
        summary_en: sanitizeNoPrice(c.summary_en),
        summary_zh: sanitizeNoPrice(c.summary_zh),
        image: sanitizeNoPrice(c.image),
        seo_title: sanitizeNoPrice(c.seo_title),
        seo_desc: sanitizeNoPrice(c.seo_desc),
        seo_keywords: sanitizeNoPrice(c.seo_keywords),
        sku_count: catSkus.length
      };
    })
    .sort((a, b) => a.sort - b.sort);

  const faqs = faqRows
    .filter((f) => f.q_en && isPublished(f.status))
    .map((f) => ({
      sort: Number(f.sort) || 99,
      q_en: sanitizeNoPrice(f.q_en),
      a_en: sanitizeNoPrice(f.a_en),
      q_zh: sanitizeNoPrice(f.q_zh || f.q_en),
      a_zh: sanitizeNoPrice(f.a_zh || f.a_en)
    }))
    .sort((a, b) => a.sort - b.sort);

  return {
    meta: {
      synced_at: new Date().toISOString(),
      source,
      total_skus: products.length,
      total_categories: categories.length,
      total_faqs: faqs.length
    },
    config,
    categories,
    products,
    faqs
  };
}

async function main() {
  loadDotEnv();
  const args = new Set(process.argv.slice(2));
  const forceCsv = args.has('--from-csv');

  const hasFeishuEnv = Boolean(
    !forceCsv &&
    process.env.FEISHU_APP_ID &&
    process.env.FEISHU_APP_SECRET &&
    process.env.FEISHU_BITABLE_APP_TOKEN &&
    process.env.FEISHU_TABLE_SITE_CONFIG &&
    process.env.FEISHU_TABLE_CATEGORIES &&
    process.env.FEISHU_TABLE_PRODUCTS &&
    process.env.FEISHU_TABLE_FAQ
  );

  let dataset;
  if (hasFeishuEnv) {
    console.log('[sync-feishu] Connecting to Feishu Open Platform Bitable API...');
    const token = await getFeishuToken(process.env.FEISHU_APP_ID, process.env.FEISHU_APP_SECRET);
    const appToken = process.env.FEISHU_BITABLE_APP_TOKEN;
    const [configRows, categoryRows, productRows, faqRows] = await Promise.all([
      fetchFeishuTable(token, appToken, process.env.FEISHU_TABLE_SITE_CONFIG),
      fetchFeishuTable(token, appToken, process.env.FEISHU_TABLE_CATEGORIES),
      fetchFeishuTable(token, appToken, process.env.FEISHU_TABLE_PRODUCTS),
      fetchFeishuTable(token, appToken, process.env.FEISHU_TABLE_FAQ)
    ]);
    dataset = normalizeDataset({
      configRows,
      categoryRows,
      productRows,
      faqRows,
      source: 'feishu-bitable-live-api'
    });
  } else {
    console.log('[sync-feishu] Reading local Feishu template CSVs from feishu-templates/...');
    const readCsv = (file) => parseCSV(fs.readFileSync(path.join(CSV_DIR, file), 'utf8'));
    dataset = normalizeDataset({
      configRows: readCsv('1_网站全局与收件配置表_SiteConfig.csv'),
      categoryRows: readCsv('2_五大产品线配置表_Categories.csv'),
      productRows: readCsv('3_38款产品规格表_Products.csv'),
      faqRows: readCsv('4_采购答疑表_FAQ.csv'),
      source: 'feishu-templates-csv'
    });
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(dataset, null, 2), 'utf8');
  console.log(
    `[sync-feishu] OK (${dataset.meta.source}) -> ${dataset.meta.total_categories} categories, ${dataset.meta.total_skus} SKUs, ${dataset.meta.total_faqs} FAQs`
  );
  console.log(
    `[sync-feishu] Inquiry Email: ${dataset.config.inquiry_email?.en || '(unset)'} | WhatsApp: ${dataset.config.whatsapp_number?.en || '(unset)'}`
  );
}

main().catch((err) => {
  console.error('[sync-feishu] ERROR:', err.message);
  process.exit(1);
});
