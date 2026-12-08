#!/usr/bin/env node
/**
 * Haining Qisheng New Material Co., Ltd. — Zero-Dependency Multi-Page Static Site Generator
 * Reads data/site-data.json (synced from Feishu Bitable) and outputs dist/:
 *  - /index.html (V3 German Precision Industrial Full-Bleed Homepage)
 *  - /products/<slug>/index.html (5 Dedicated SEO/GEO Category Landing Pages)
 *  - /privacy-policy/index.html (B2B GDPR Privacy Policy)
 *  - /robots.txt, /sitemap.xml, /llms.txt (100% auto-generated from live Feishu data)
 *  - /og-share.jpg & /images/*.jpg (copied from public/)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'data', 'site-data.json');
const PUB_DIR = path.join(ROOT, 'public');
const DIST_DIR = path.join(ROOT, 'dist');

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeJson(obj) {
  return JSON.stringify(obj, null, 2).replace(/<\//g, '<\\/');
}

function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function cfg(data, key, lang = 'en', fallback = '') {
  return data.config?.[key]?.[lang] ?? data.config?.[key]?.en ?? fallback;
}

function buildAnalyticsSnippet(data) {
  const ga4 = cfg(data, 'ga4_id', 'en', '').trim();
  const gads = cfg(data, 'gads_id', 'en', '').trim();
  const primary = ga4 || gads;
  if (!primary) return '';
  return `
  <script async src="https://www.googletagmanager.com/gtag/js?id=${esc(primary)}"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    ${ga4 ? `gtag('config', '${esc(ga4)}');` : ''}
    ${gads ? `gtag('config', '${esc(gads)}');` : ''}
  </script>`;
}

const SHARED_CSS = `
    :root {
      --white: #ffffff;
      --silver-bg: #f3f5f7;
      --silver-2: #eaedf1;
      --line: #dce1e7;
      --line-dark: #c4ccd5;
      --graphite: #111820;
      --steel: #4e5968;
      --slate-muted: #7c8796;
      --blue: #00509e;
      --blue-hover: #003d7a;
      --wa: #15803d;
      --wa-hover: #166534;
    }
    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; overflow-x: hidden; }
    body {
      margin: 0;
      overflow-x: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "Inter", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      background: var(--white);
      color: var(--graphite);
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }
    .container { max-width: 1280px; margin: 0 auto; padding: 0 40px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-variant-numeric: tabular-nums; }

    /* Flush Architectural Top Header */
    header {
      position: sticky; top: 0; z-index: 100;
      background: rgba(255, 255, 255, 0.96);
      backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--line);
    }
    .nav-inner { height: 72px; display: flex; align-items: center; justify-content: space-between; gap: 20px; }
    .brand { display: flex; align-items: center; gap: 11px; text-decoration: none; color: var(--graphite); min-width: 0; }
    .brand-bar { width: 4px; height: 24px; background: var(--blue); flex-shrink: 0; }
    .brand-stack { display: flex; flex-direction: column; min-width: 0; }
    .brand-name { font-size: 14px; font-weight: 700; letter-spacing: 0.08em; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .brand-sub { font-size: 10.5px; color: var(--slate-muted); letter-spacing: 0.02em; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .nav-links { display: flex; align-items: center; gap: 26px; flex-shrink: 0; }
    .nav-links a { text-decoration: none; color: var(--steel); font-size: 13px; font-weight: 500; letter-spacing: 0.02em; transition: color 0.15s; white-space: nowrap; }
    .nav-links a:hover, .nav-links a.active { color: var(--blue); }
    .nav-right { display: flex; align-items: center; gap: 12px; flex-shrink: 0; }
    .lang-toggle { display: inline-flex; border: 1px solid var(--line-dark); border-radius: 2px; overflow: hidden; flex-shrink: 0; }
    .lang-toggle button {
      border: none; background: var(--white); color: var(--slate-muted);
      font-size: 11px; font-weight: 600; padding: 6px 9px; cursor: pointer; letter-spacing: 0.03em; white-space: nowrap;
    }
    .lang-toggle button.active { background: var(--graphite); color: var(--white); }
    .nav-cta-desktop { white-space: nowrap; }

    /* Mobile Hamburger & Drawer */
    .menu-btn {
      display: none; align-items: center; justify-content: center;
      width: 34px; height: 32px; border: 1px solid var(--line-dark); border-radius: 2px;
      background: var(--white); color: var(--graphite); cursor: pointer; padding: 0; flex-shrink: 0;
    }
    .menu-btn:hover { background: var(--silver-bg); }
    .mobile-drawer {
      display: none; background: var(--white); border-top: 1px solid var(--line);
      padding: 8px 16px 18px; box-shadow: 0 14px 28px rgba(17, 24, 32, 0.08);
    }
    .mobile-drawer.open { display: block; }
    .mobile-drawer a {
      display: flex; justify-content: space-between; align-items: center;
      padding: 13px 0; border-bottom: 1px solid var(--line);
      text-decoration: none; color: var(--graphite); font-size: 14px; font-weight: 500;
    }
    .mobile-drawer a span.m-arrow { color: var(--slate-muted); font-size: 12px; }
    .mobile-drawer .m-cta { margin-top: 14px; width: 100%; }

    /* Precision Buttons */
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      padding: 12px 24px; border-radius: 2px; font-size: 13px; font-weight: 600;
      letter-spacing: 0.03em; border: 1px solid transparent; cursor: pointer; text-decoration: none;
      transition: background 0.15s, color 0.15s, border-color 0.15s;
    }
    .btn-sm { padding: 9px 18px; font-size: 12px; }
    .btn-blue { background: var(--blue); color: var(--white); }
    .btn-blue:hover { background: var(--blue-hover); }
    .btn-wa { background: var(--wa); color: var(--white); }
    .btn-wa:hover { background: var(--wa-hover); }
    .btn-line { background: transparent; color: var(--graphite); border-color: var(--line-dark); }
    .btn-line:hover { border-color: var(--graphite); background: var(--silver-bg); }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }

    /* HERO — Restrained Header + Full-Bleed High-Impact Visual Banner */
    .hero { padding: 0 0 44px; border-bottom: 1px solid var(--line); background: var(--white); }
    .hero-top { display: flex; justify-content: space-between; align-items: flex-end; gap: 32px; padding: 26px 0 20px; flex-wrap: wrap; }
    .hero-lead { min-width: 0; }
    .index-tag { font-size: 10.5px; font-weight: 600; letter-spacing: 0.11em; text-transform: uppercase; color: var(--blue); margin-bottom: 6px; display: block; }
    .hero h1 { margin: 0; font-size: clamp(22px, 2.3vw, 31px); font-weight: 500; line-height: 1.2; letter-spacing: -0.02em; color: var(--graphite); }
    .hero-sub { margin: 5px 0 0; font-size: 13px; color: var(--slate-muted); letter-spacing: 0.01em; line-height: 1.5; }
    .hero-actions { display: flex; flex-wrap: wrap; gap: 10px; flex-shrink: 0; }
    .hero-frame {
      width: 100%; background: var(--silver-bg);
      border-top: 1px solid var(--line); border-bottom: 1px solid var(--line);
      overflow: hidden; height: clamp(460px, 64vh, 660px);
    }
    .hero-frame img { width: 100%; height: 100%; object-fit: cover; object-position: center 55%; display: block; }

    /* Technical Spec Ledger */
    .spec-ledger { display: grid; grid-template-columns: repeat(4, 1fr); border-bottom: 1px solid var(--line); margin-top: 0; }
    .ledger-cell { padding: 20px 24px 20px 0; border-right: 1px solid var(--line); }
    .ledger-cell:not(:first-child) { padding-left: 24px; }
    .ledger-cell:last-child { border-right: none; padding-right: 0; }
    .ledger-k { font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--slate-muted); margin-bottom: 6px; }
    .ledger-v { font-size: 14.5px; font-weight: 600; color: var(--graphite); }

    /* Swiss 12-Column Section Rhythm */
    .sec { padding: 104px 0; border-bottom: 1px solid var(--line); }
    .sec-compact { padding: 64px 0; border-bottom: 1px solid var(--line); }
    .sec-silver { background: var(--silver-bg); }
    .swiss-layout { display: grid; grid-template-columns: 3fr 9fr; gap: 48px; align-items: start; }
    .sec-rail { position: sticky; top: 104px; }
    .sec-num { font-size: 11px; letter-spacing: 0.12em; color: var(--blue); font-weight: 600; margin-bottom: 12px; display: block; }
    .sec-rail h2 { margin: 0 0 14px; font-size: 25px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.24; color: var(--graphite); }
    .sec-rail p { margin: 0; font-size: 13.5px; color: var(--steel); line-height: 1.65; }

    /* Product Portfolio Grid */
    .cat-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 42px 32px; }
    .cat-item { display: flex; flex-direction: column; text-decoration: none; color: inherit; }
    .cat-img { background: var(--silver-bg); border: 1px solid var(--line); aspect-ratio: 16 / 10; overflow: hidden; margin-bottom: 15px; }
    .cat-img img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.55s cubic-bezier(.2,.8,.2,1); }
    .cat-item:hover .cat-img img { transform: scale(1.035); }
    .cat-meta {
      display: flex; justify-content: space-between; align-items: baseline;
      padding-bottom: 10px; border-bottom: 1px solid var(--line); margin-bottom: 10px; gap: 10px;
    }
    .cat-title { font-size: 16.5px; font-weight: 600; color: var(--graphite); letter-spacing: -0.01em; }
    .cat-item:hover .cat-title { color: var(--blue); }
    .cat-gsm { font-size: 12px; color: var(--slate-muted); white-space: nowrap; }
    .cat-foot { display: flex; justify-content: space-between; align-items: center; font-size: 13px; color: var(--steel); gap: 10px; }
    .cat-arrow { color: var(--blue); font-weight: 600; transition: transform 0.2s; flex-shrink: 0; }
    .cat-item:hover .cat-arrow { transform: translateX(4px); }

    /* German Technical Data Sheet Table */
    .tab-bar { display: flex; flex-wrap: wrap; gap: 26px; border-bottom: 1px solid var(--line); margin-bottom: 24px; }
    .tab-btn {
      border: none; background: transparent; padding: 0 0 13px;
      font-size: 13px; font-weight: 500; color: var(--slate-muted); cursor: pointer;
      border-bottom: 2px solid transparent; margin-bottom: -1px; transition: color 0.15s;
    }
    .tab-btn:hover { color: var(--graphite); }
    .tab-btn.active { color: var(--graphite); font-weight: 600; border-bottom-color: var(--blue); }
    .tab-count { font-size: 11px; color: var(--slate-muted); margin-left: 4px; }
    .table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th {
      text-align: left; padding: 11px 12px; font-size: 11px; text-transform: uppercase;
      letter-spacing: 0.07em; color: var(--slate-muted); border-bottom: 1px solid var(--graphite); font-weight: 600; white-space: nowrap;
    }
    th:first-child, td:first-child { padding-left: 0; }
    td { padding: 13px 12px; border-bottom: 1px solid var(--line); color: var(--steel); vertical-align: middle; }
    tbody tr:hover { background: var(--silver-bg); }
    .td-code { color: var(--blue); font-weight: 600; white-space: nowrap; font-size: 12px; }
    .td-name-main { color: var(--graphite); font-weight: 600; display: block; line-height: 1.35; }
    .td-name-sub { color: var(--slate-muted); font-size: 11.5px; display: block; margin-top: 2px; }
    .td-btn {
      border: 1px solid var(--line-dark); background: var(--white); color: var(--graphite);
      font-size: 11.5px; font-weight: 600; padding: 6px 12px; border-radius: 2px; cursor: pointer; white-space: nowrap;
    }
    .td-btn:hover { border-color: var(--blue); color: var(--blue); }
    .table-note {
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px;
      margin-top: 18px; font-size: 12px; color: var(--slate-muted);
    }

    /* OEM & Packing Section */
    .eng-box { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; align-items: center; }
    .eng-media { background: var(--white); border: 1px solid var(--line); overflow: hidden; }
    .eng-media img { width: 100%; display: block; }
    .eng-row { display: grid; grid-template-columns: 36px 1fr; gap: 16px; padding: 18px 0; border-bottom: 1px solid var(--line); }
    .eng-row:first-child { border-top: 1px solid var(--line); }
    .eng-idx { font-size: 12px; color: var(--blue); font-weight: 600; padding-top: 2px; }
    .eng-row strong { display: block; font-size: 14.5px; color: var(--graphite); margin-bottom: 4px; }
    .eng-row span { font-size: 13px; color: var(--steel); line-height: 1.55; }

    /* Factory 2x2 Architectural Gallery */
    .two-up { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-bottom: 44px; }
    .gallery-card img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border: 1px solid var(--line); display: block; margin-bottom: 12px; background: var(--silver-bg); }
    .gallery-card strong { font-size: 14px; color: var(--graphite); display: block; }
    .gallery-card span { font-size: 12.5px; color: var(--slate-muted); }
    .fcl-list { border-top: 1px solid var(--graphite); }
    .fcl-item { display: grid; grid-template-columns: 2fr 3fr; padding: 16px 0; border-bottom: 1px solid var(--line); font-size: 13.5px; gap: 16px; }
    .fcl-item span { color: var(--slate-muted); }
    .fcl-item strong { color: var(--graphite); font-weight: 600; }

    /* Procurement FAQ */
    .faq-list { border-top: 1px solid var(--graphite); }
    .faq-item { border-bottom: 1px solid var(--line); }
    .faq-item summary {
      list-style: none; cursor: pointer; padding: 20px 0;
      display: flex; justify-content: space-between; align-items: baseline; gap: 20px;
      font-size: 14.5px; font-weight: 600; color: var(--graphite);
    }
    .faq-item summary::-webkit-details-marker { display: none; }
    .faq-item summary .faq-idx { font-size: 11px; color: var(--blue); margin-right: 12px; font-weight: 600; }
    .faq-item summary .faq-plus { color: var(--slate-muted); font-weight: 400; font-size: 16px; transition: transform 0.15s; flex-shrink: 0; }
    .faq-item[open] summary .faq-plus { transform: rotate(45deg); color: var(--blue); }
    .faq-item p { margin: 0 0 20px; padding-left: 34px; font-size: 13.5px; color: var(--steel); line-height: 1.7; max-width: 720px; }

    /* Contact & Inquiry */
    .contact-grid { display: grid; grid-template-columns: 5fr 7fr; gap: 60px; align-items: start; }
    .coord-row { padding: 14px 0; border-bottom: 1px solid var(--line); display: flex; justify-content: space-between; gap: 12px; font-size: 13.5px; }
    .coord-row:first-of-type { border-top: 1px solid var(--line); }
    .coord-row span { color: var(--slate-muted); }
    .coord-row strong { color: var(--graphite); text-align: right; word-break: break-word; }
    .coord-row a { color: var(--blue); text-decoration: none; }
    .coord-row a:hover { text-decoration: underline; }

    .form-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 15px; }
    .field label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: var(--steel); }
    .field input, .field select, .field textarea {
      border: 1px solid var(--line-dark); border-radius: 2px; padding: 11px 12px;
      font-size: 13.5px; font-family: inherit; background: var(--white); color: var(--graphite); outline: none;
    }
    .field input:focus, .field select:focus, .field textarea:focus { border-color: var(--blue); }
    .form-actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    .form-status {
      margin-top: 14px; padding: 14px 16px; border: 1px solid var(--line-dark);
      background: var(--silver-bg); font-size: 13px; color: var(--graphite); display: none;
    }
    .form-status.ok { display: block; border-color: #15803d; background: #f0fdf4; }
    .form-status.err { display: block; border-color: #b91c1c; background: #fef2f2; color: #991b1b; }

    /* Breadcrumb & Category Subpage Header */
    .crumb { padding: 18px 0 0; font-size: 12px; color: var(--slate-muted); display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .crumb a { color: var(--steel); text-decoration: none; }
    .crumb a:hover { color: var(--blue); }
    .sub-hero { padding: 20px 0 56px; border-bottom: 1px solid var(--line); }
    .sub-hero-grid { display: grid; grid-template-columns: 6fr 6fr; gap: 48px; align-items: center; margin-top: 20px; }
    .sub-hero h1 { margin: 8px 0 12px; font-size: clamp(24px, 2.8vw, 34px); font-weight: 600; line-height: 1.18; letter-spacing: -0.02em; }
    .sub-hero p { margin: 0 0 20px; font-size: 14px; color: var(--steel); line-height: 1.65; }
    .sub-hero-img { border: 1px solid var(--line); overflow: hidden; aspect-ratio: 16 / 10; background: var(--silver-bg); }
    .sub-hero-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .sibling-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; }
    .sibling-card {
      border: 1px solid var(--line); background: var(--white); padding: 16px; text-decoration: none; color: inherit;
      display: flex; flex-direction: column; justify-content: space-between; gap: 8px; transition: border-color 0.15s;
    }
    .sibling-card:hover { border-color: var(--blue); }
    .sibling-card strong { font-size: 13.5px; color: var(--graphite); }
    .sibling-card span { font-size: 11.5px; color: var(--slate-muted); }

    /* Footer */
    footer { padding: 40px 0; font-size: 12px; color: var(--slate-muted); background: var(--white); border-top: 1px solid var(--line); }
    .foot-inner { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px; }
    .foot-links { display: flex; gap: 18px; flex-wrap: wrap; }
    .foot-links a { color: var(--slate-muted); text-decoration: none; }
    .foot-links a:hover { color: var(--blue); }

    /* Fixed Action Rail */
    .action-rail {
      position: fixed; right: 24px; bottom: 24px; z-index: 90;
      display: flex; border: 1px solid var(--line-dark); background: var(--white);
      box-shadow: 0 12px 28px rgba(17, 24, 32, 0.12);
    }
    .rail-btn {
      border: none; padding: 11px 16px; font-size: 12px; font-weight: 600; cursor: pointer;
      display: inline-flex; align-items: center; gap: 7px; letter-spacing: 0.02em; text-decoration: none;
    }
    .rail-wa { background: var(--white); color: var(--wa); border-right: 1px solid var(--line); }
    .rail-wa:hover { background: var(--silver-bg); }
    .rail-q { background: var(--blue); color: var(--white); }
    .rail-q:hover { background: var(--blue-hover); }

    /* Modal */
    .modal-bg {
      display: none; position: fixed; inset: 0; z-index: 200;
      background: rgba(17, 24, 32, 0.55); align-items: center; justify-content: center;
      padding: 20px; overflow-y: auto; -webkit-overflow-scrolling: touch;
    }
    .modal-bg.open { display: flex; }
    .modal-card {
      background: var(--white); border: 1px solid var(--line-dark);
      width: 100%; max-width: 480px; max-height: 90dvh; overflow-y: auto;
      -webkit-overflow-scrolling: touch; padding: 26px; box-sizing: border-box;
    }
    .modal-head {
      display: flex; justify-content: space-between; align-items: flex-start; gap: 12px;
      padding-bottom: 14px; border-bottom: 1px solid var(--line); margin-bottom: 16px;
    }
    .modal-close {
      border: 1px solid var(--line-dark); background: var(--white); color: var(--graphite);
      width: 34px; height: 34px; display: inline-flex; align-items: center; justify-content: center;
      font-size: 14px; cursor: pointer; flex-shrink: 0; border-radius: 2px;
    }
    .modal-close:hover { background: var(--silver-bg); }

    @media (max-width: 1120px) {
      .nav-links { gap: 18px; }
      .brand-sub { display: none; }
    }
    @media (max-width: 960px) {
      .container { padding: 0 16px; }
      .nav-inner { height: 58px; gap: 10px; }
      .brand { flex: 1; gap: 9px; }
      .brand-bar { width: 3px; height: 18px; }
      .brand-name { font-size: 13px; letter-spacing: 0.04em; }
      .brand-sub { display: none; }
      .nav-links { display: none; }
      .nav-cta-desktop { display: none; }
      .nav-right { gap: 8px; }
      .lang-toggle button { padding: 5px 8px; font-size: 11px; }
      .menu-btn { display: inline-flex; }
      .hero { padding: 0 0 32px; }
      .hero-top { gap: 14px; padding: 18px 0 16px; }
      .hero-sub { font-size: 12px; }
      .hero-frame { height: clamp(270px, 44vh, 390px); }
      .hero-top, .swiss-layout, .cat-grid, .eng-box, .two-up, .contact-grid, .fcl-item, .sub-hero-grid { grid-template-columns: 1fr; gap: 22px; }
      .sibling-grid { grid-template-columns: 1fr 1fr; }
      .form-2 { grid-template-columns: 1fr; gap: 0; }
      .field input, .field select, .field textarea { font-size: 16px; padding: 10px 12px; }
      .modal-bg { align-items: flex-end; padding: 0; }
      .modal-card {
        max-width: 100%; max-height: 86dvh; border-left: none; border-right: none; border-bottom: none;
        padding: 18px 16px calc(20px + env(safe-area-inset-bottom, 0px));
      }
      .modal-card .field { margin-bottom: 11px; }
      .modal-card textarea { min-height: 76px; max-height: 120px; }
      .spec-ledger { grid-template-columns: repeat(2, 1fr); column-gap: 16px; margin-top: 0; }
      .ledger-cell { border-right: none; padding: 14px 0 !important; border-bottom: 1px solid var(--line); }
      .ledger-v { font-size: 13px; }
      .sec { padding: 56px 0; }
      .sec-rail { position: static; }
      .tab-bar { flex-wrap: nowrap; overflow-x: auto; -webkit-overflow-scrolling: touch; gap: 18px; scrollbar-width: none; }
      .tab-bar::-webkit-scrollbar { display: none; }
      .tab-btn { white-space: nowrap; flex-shrink: 0; }
      .faq-item p { padding-left: 0; }
      .action-rail { right: 12px; bottom: 14px; }
      .rail-btn { padding: 10px 13px; font-size: 12px; }
      footer { padding: 36px 0 84px; }
    }
`;

function renderHeader(data, activePath = '/') {
  const isHome = activePath === '/';
  const link = (hash) => (isHome ? hash : `/${hash}`);
  return `
  <header>
    <div class="container nav-inner">
      <a href="/" class="brand">
        <span class="brand-bar"></span>
        <span class="brand-stack">
          <span class="brand-name" data-i18n="brand_main">${esc(cfg(data, 'brand_main', 'en'))}</span>
          <span class="brand-sub" data-i18n="brand_sub">${esc(cfg(data, 'brand_sub', 'en'))}</span>
        </span>
      </a>
      <nav class="nav-links">
        <a href="${link('#portfolio')}" class="${activePath.startsWith('/products/') ? 'active' : ''}" data-i18n="nav_1">Portfolio</a>
        <a href="${link('#specs')}" data-i18n="nav_3">Catalog (${data.meta.total_skus} SKUs)</a>
        <a href="${link('#oem')}" data-i18n="nav_2">OEM &amp; Packing</a>
        <a href="${link('#manufacturing')}" data-i18n="nav_4">Factory</a>
        <a href="${link('#faq')}" data-i18n="nav_faq">FAQ</a>
        <a href="${link('#contact')}" data-i18n="nav_5">Samples &amp; Inquiry</a>
      </nav>
      <div class="nav-right">
        <div class="lang-toggle" title="Switch EN / 中文">
          <button id="btnEn" class="active" onclick="setLang('en')">EN</button>
          <button id="btnZh" onclick="setLang('zh')">中文</button>
        </div>
        <button class="btn btn-blue btn-sm nav-cta-desktop" onclick="openModal('Wholesale FOB / CIF Quotation')" data-i18n="nav_cta">Request Quote</button>
        <button id="menuBtn" class="menu-btn" aria-label="Toggle navigation menu" aria-expanded="false" onclick="toggleMobileMenu()">
          <svg id="menuIconOpen" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="7" x2="21" y2="7"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="17" x2="21" y2="17"/></svg>
          <svg id="menuIconClose" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:none;"><line x1="5" y1="5" x2="19" y2="19"/><line x1="19" y1="5" x2="5" y2="19"/></svg>
        </button>
      </div>
    </div>
    <nav id="mobileDrawer" class="mobile-drawer" aria-label="Mobile navigation">
      <a href="${link('#portfolio')}" onclick="closeMobileMenu()"><span data-i18n="nav_1">Portfolio</span><span class="m-arrow">→</span></a>
      <a href="${link('#specs')}" onclick="closeMobileMenu()"><span data-i18n="nav_3">Catalog (${data.meta.total_skus} SKUs)</span><span class="m-arrow">→</span></a>
      <a href="${link('#oem')}" onclick="closeMobileMenu()"><span data-i18n="nav_2">OEM &amp; Packing</span><span class="m-arrow">→</span></a>
      <a href="${link('#manufacturing')}" onclick="closeMobileMenu()"><span data-i18n="nav_4">Factory</span><span class="m-arrow">→</span></a>
      <a href="${link('#faq')}" onclick="closeMobileMenu()"><span data-i18n="nav_faq">FAQ</span><span class="m-arrow">→</span></a>
      <a href="${link('#contact')}" onclick="closeMobileMenu()"><span data-i18n="nav_5">Samples &amp; Inquiry</span><span class="m-arrow">→</span></a>
      <button class="btn btn-blue btn-sm m-cta" onclick="closeMobileMenu(); openModal('Wholesale FOB / CIF Quotation')" data-i18n="nav_cta">Request Quote</button>
    </nav>
  </header>`;
}

function renderFooterAndModal(data) {
  return `
  <footer>
    <div class="container foot-inner">
      <div class="mono" data-i18n="ft_left">© 2026 HAINING QISHENG NEW MATERIAL CO., LTD. · ALL RIGHTS RESERVED</div>
      <div class="foot-links">
        <a href="/privacy-policy/" data-i18n="ft_priv">Privacy Policy</a>
        <a href="/llms.txt">LLMs.txt</a>
        <a href="/sitemap.xml">Sitemap</a>
      </div>
    </div>
  </footer>

  <!-- Fixed Action Rail -->
  <div class="action-rail">
    <button class="rail-btn rail-wa" onclick="openDirectWhatsApp('General Wholesale & Sample Inquiry')">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
      WhatsApp
    </button>
    <button class="rail-btn rail-q" onclick="openModal('Quick Mill Inquiry')" data-i18n="rail_q">Request Quote</button>
  </div>

  <!-- Quick Quote Modal -->
  <div id="modal" class="modal-bg" onclick="if(event.target===this) closeModal()">
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
      <div class="modal-head">
        <div style="min-width:0;">
          <strong id="modalTitle" style="font-size:15px;display:block;line-height:1.3;" data-i18n="md_t">Haining Qisheng — Wholesale Quote</strong>
          <div id="modalCtx" class="mono" style="font-size:11.5px;color:var(--blue);margin-top:4px;word-break:break-word;"></div>
        </div>
        <button class="modal-close" aria-label="Close" onclick="closeModal()">✕</button>
      </div>
      <form id="modalForm" onsubmit="submitInquiryForm(event, 'modal')">
        <div class="form-2">
          <div class="field"><label data-i18n="fm_n">Name *</label><input name="name" required placeholder="Your name" /></div>
          <div class="field"><label data-i18n="fm_c">Company *</label><input name="company" required placeholder="Company name" /></div>
        </div>
        <div class="form-2">
          <div class="field"><label data-i18n="fm_e">Business Email *</label><input name="email" type="email" required placeholder="name@company.com" /></div>
          <div class="field"><label data-i18n="fm_p">Country / Port *</label><input name="country_port" required placeholder="Germany / Hamburg" /></div>
        </div>
        <div class="field"><label>WhatsApp / Tel</label><input name="whatsapp" placeholder="+49 / +1 / +52 ..." /></div>
        <div class="field"><label data-i18n="fm_m">Target SKUs / Size (A4/A3) / Sample Request *</label><textarea id="modalMsg" name="message" required rows="3"></textarea></div>
        <div class="form-actions">
          <button type="submit" class="btn btn-blue" style="flex:1;" data-i18n="md_b">Send Inquiry</button>
          <button type="button" class="btn btn-wa" onclick="submitAndOpenWhatsApp('modal')" data-i18n="btn_wa_send">Send via WhatsApp</button>
        </div>
        <div id="modalStatus" class="form-status"></div>
      </form>
    </div>
  </div>`;
}

function buildI18nPayload(data) {
  const en = {
    brand_main: cfg(data, 'brand_main', 'en'),
    brand_sub: cfg(data, 'brand_sub', 'en'),
    nav_1: 'Portfolio',
    nav_3: `Catalog (${data.meta.total_skus} SKUs)`,
    nav_2: 'OEM & Packing',
    nav_4: 'Factory',
    nav_faq: 'FAQ',
    nav_5: 'Samples & Inquiry',
    nav_cta: 'Request Quote',
    h_tag: cfg(data, 'hero_tag', 'en'),
    h_title: cfg(data, 'hero_title', 'en'),
    h_desc: cfg(data, 'hero_sub', 'en'),
    h_b1: cfg(data, 'hero_btn1', 'en'),
    h_b2: cfg(data, 'hero_btn2', 'en'),
    l1_k: cfg(data, 'ledger1_k', 'en'), l1_v: cfg(data, 'ledger1_v', 'en'),
    l2_k: cfg(data, 'ledger2_k', 'en'), l2_v: cfg(data, 'ledger2_v', 'en'),
    l3_k: cfg(data, 'ledger3_k', 'en'), l3_v: cfg(data, 'ledger3_v', 'en'),
    l4_k: cfg(data, 'ledger4_k', 'en'), l4_v: cfg(data, 'ledger4_v', 'en'),
    p_h: cfg(data, 'portfolio_h', 'en'), p_d: cfg(data, 'portfolio_d', 'en'),
    c6_t: cfg(data, 'oem_card_t', 'en'), c6_s: cfg(data, 'oem_card_s', 'en'),
    s_h: cfg(data, 'catalog_h', 'en'), s_d: cfg(data, 'catalog_d', 'en'),
    s_note: cfg(data, 'catalog_note', 'en'), s_pdf: 'Request Full FOB Price List',
    e_h: cfg(data, 'oem_h', 'en'), e_d: cfg(data, 'oem_d', 'en'),
    l1_t: cfg(data, 'oem_1_t', 'en'), l1_d: cfg(data, 'oem_1_d', 'en'),
    l2_t: cfg(data, 'oem_2_t', 'en'), l2_d: cfg(data, 'oem_2_d', 'en'),
    l3_t: cfg(data, 'oem_3_t', 'en'), l3_d: cfg(data, 'oem_3_d', 'en'),
    l4_t: cfg(data, 'oem_4_t', 'en'), l4_d: cfg(data, 'oem_4_d', 'en'),
    l5_t: cfg(data, 'oem_5_t', 'en'), l5_d: cfg(data, 'oem_5_d', 'en'),
    m_h: cfg(data, 'factory_h', 'en'), m_d: cfg(data, 'factory_d', 'en'),
    g1_t: cfg(data, 'fac_g1_t', 'en'), g1_d: cfg(data, 'fac_g1_d', 'en'),
    g2_t: cfg(data, 'fac_g2_t', 'en'), g2_d: cfg(data, 'fac_g2_d', 'en'),
    g3_t: cfg(data, 'fac_g3_t', 'en'), g3_d: cfg(data, 'fac_g3_d', 'en'),
    g4_t: cfg(data, 'fac_g4_t', 'en'), g4_d: cfg(data, 'fac_g4_d', 'en'),
    f1_k: cfg(data, 'fact_1_k', 'en'), f1_v: cfg(data, 'fact_1_v', 'en'),
    f2_k: cfg(data, 'fact_2_k', 'en'), f2_v: cfg(data, 'fact_2_v', 'en'),
    f3_k: cfg(data, 'fact_3_k', 'en'), f3_v: cfg(data, 'fact_3_v', 'en'),
    f4_k: cfg(data, 'fact_4_k', 'en'), f4_v: cfg(data, 'fact_4_v', 'en'),
    faq_h: cfg(data, 'faq_h', 'en'), faq_d: cfg(data, 'faq_d', 'en'),
    ct_h: cfg(data, 'contact_h', 'en'), ct_d: cfg(data, 'contact_d', 'en'),
    cd_co: 'Company', cd_co_v: 'Haining Qisheng New Material Co., Ltd.',
    cd_loc: 'Location', cd_loc_v: cfg(data, 'company_loc', 'en'),
    cd_port: 'Nearest Ports', cd_port_v: cfg(data, 'company_ports', 'en'),
    cd_mail: cfg(data, 'inquiry_email', 'en'),
    cd_wa: cfg(data, 'whatsapp_display', 'en'),
    cd_note: cfg(data, 'contact_note', 'en'),
    fm_n: 'Name *', fm_c: 'Company *', fm_e: 'Business Email *', fm_p: 'Country / Port *',
    fm_v: 'Order Volume *', fm_m: 'Target SKUs / Size (A4/A3) / Sample Request *',
    fm_b: 'Submit Wholesale Inquiry', btn_wa_send: 'Send via WhatsApp',
    ft_left: '© 2026 HAINING QISHENG NEW MATERIAL CO., LTD. · ALL RIGHTS RESERVED',
    ft_priv: 'Privacy Policy',
    rail_q: 'Request Quote', md_t: 'Haining Qisheng — Wholesale Quote', md_b: 'Send Inquiry',
    back_home: '← Back to Full Catalog', other_lines: 'Explore Other Product Lines',
    th: ['Code', 'Product Name (EN / 中文)', 'GSM', 'Size', 'Sheets/Pk', 'Packs/Ctn', 'MOQ', 'Features / OEM', '']
  };

  const zh = {
    brand_main: cfg(data, 'brand_main', 'zh'),
    brand_sub: cfg(data, 'brand_sub', 'zh'),
    nav_1: '五大产品线',
    nav_3: `全系 ${data.meta.total_skus} 款规格`,
    nav_2: 'OEM 与箱规',
    nav_4: '源头工厂',
    nav_faq: '采购答疑',
    nav_5: '索样与询盘',
    nav_cta: '获取报价',
    h_tag: cfg(data, 'hero_tag', 'zh'),
    h_title: cfg(data, 'hero_title', 'zh'),
    h_desc: cfg(data, 'hero_sub', 'zh'),
    h_b1: cfg(data, 'hero_btn1', 'zh'),
    h_b2: cfg(data, 'hero_btn2', 'zh'),
    l1_k: cfg(data, 'ledger1_k', 'zh'), l1_v: cfg(data, 'ledger1_v', 'zh'),
    l2_k: cfg(data, 'ledger2_k', 'zh'), l2_v: cfg(data, 'ledger2_v', 'zh'),
    l3_k: cfg(data, 'ledger3_k', 'zh'), l3_v: cfg(data, 'ledger3_v', 'zh'),
    l4_k: cfg(data, 'ledger4_k', 'zh'), l4_v: cfg(data, 'ledger4_v', 'zh'),
    p_h: cfg(data, 'portfolio_h', 'zh'), p_d: cfg(data, 'portfolio_d', 'zh'),
    c6_t: cfg(data, 'oem_card_t', 'zh'), c6_s: cfg(data, 'oem_card_s', 'zh'),
    s_h: cfg(data, 'catalog_h', 'zh'), s_d: cfg(data, 'catalog_d', 'zh'),
    s_note: cfg(data, 'catalog_note', 'zh'), s_pdf: '索取全系 FOB 批发报价单',
    e_h: cfg(data, 'oem_h', 'zh'), e_d: cfg(data, 'oem_d', 'zh'),
    l1_t: cfg(data, 'oem_1_t', 'zh'), l1_d: cfg(data, 'oem_1_d', 'zh'),
    l2_t: cfg(data, 'oem_2_t', 'zh'), l2_d: cfg(data, 'oem_2_d', 'zh'),
    l3_t: cfg(data, 'oem_3_t', 'zh'), l3_d: cfg(data, 'oem_3_d', 'zh'),
    l4_t: cfg(data, 'oem_4_t', 'zh'), l4_d: cfg(data, 'oem_4_d', 'zh'),
    l5_t: cfg(data, 'oem_5_t', 'zh'), l5_d: cfg(data, 'oem_5_d', 'zh'),
    m_h: cfg(data, 'factory_h', 'zh'), m_d: cfg(data, 'factory_d', 'zh'),
    g1_t: cfg(data, 'fac_g1_t', 'zh'), g1_d: cfg(data, 'fac_g1_d', 'zh'),
    g2_t: cfg(data, 'fac_g2_t', 'zh'), g2_d: cfg(data, 'fac_g2_d', 'zh'),
    g3_t: cfg(data, 'fac_g3_t', 'zh'), g3_d: cfg(data, 'fac_g3_d', 'zh'),
    g4_t: cfg(data, 'fac_g4_t', 'zh'), g4_d: cfg(data, 'fac_g4_d', 'zh'),
    f1_k: cfg(data, 'fact_1_k', 'zh'), f1_v: cfg(data, 'fact_1_v', 'zh'),
    f2_k: cfg(data, 'fact_2_k', 'zh'), f2_v: cfg(data, 'fact_2_v', 'zh'),
    f3_k: cfg(data, 'fact_3_k', 'zh'), f3_v: cfg(data, 'fact_3_v', 'zh'),
    f4_k: cfg(data, 'fact_4_k', 'zh'), f4_v: cfg(data, 'fact_4_v', 'zh'),
    faq_h: cfg(data, 'faq_h', 'zh'), faq_d: cfg(data, 'faq_d', 'zh'),
    ct_h: cfg(data, 'contact_h', 'zh'), ct_d: cfg(data, 'contact_d', 'zh'),
    cd_co: '公司名称', cd_co_v: '海宁骐盛新材料有限公司',
    cd_loc: '工厂所在地', cd_loc_v: cfg(data, 'company_loc', 'zh'),
    cd_port: '就近出口港', cd_port_v: cfg(data, 'company_ports', 'zh'),
    cd_mail: cfg(data, 'inquiry_email', 'zh'),
    cd_wa: cfg(data, 'whatsapp_display', 'zh'),
    cd_note: cfg(data, 'contact_note', 'zh'),
    fm_n: '联系人姓名 *', fm_c: '公司名称 *', fm_e: '企业邮箱 *', fm_p: '目的国 / 港口 *',
    fm_v: '预计采购量级 *', fm_m: '目标型号 / 规格(A4/A3) / 索样需求 *',
    fm_b: '提交批发询盘', btn_wa_send: '直发 WhatsApp',
    ft_left: '© 2026 海宁骐盛新材料有限公司 · 版权所有',
    ft_priv: '隐私政策',
    rail_q: '获取报价', md_t: '海宁骐盛新材料 — 批发报价咨询', md_b: '发送询盘',
    back_home: '← 返回首页查看全系规格', other_lines: '浏览其他四大产品线',
    th: ['编码', '产品名称（中英文对照）', '克重', '规格', '张/包', '包/箱', '起订量 MOQ', '特性 / OEM', '']
  };

  data.categories.forEach((cat, idx) => {
    const n = idx + 1;
    en[`cat_${cat.slug}_t`] = cat.name_en;
    en[`cat_${cat.slug}_s`] = cat.summary_en;
    en[`tab_${cat.slug}`] = cat.tab_en;
    zh[`cat_${cat.slug}_t`] = cat.name_zh;
    zh[`cat_${cat.slug}_s`] = cat.summary_zh;
    zh[`tab_${cat.slug}`] = cat.tab_zh;
    en[`c${n}_t`] = cat.name_en; en[`c${n}_s`] = cat.summary_en;
    zh[`c${n}_t`] = cat.name_zh; zh[`c${n}_s`] = cat.summary_zh;
  });

  data.faqs.forEach((f, idx) => {
    const n = idx + 1;
    en[`fq${n}_q`] = f.q_en; en[`fq${n}_a`] = f.a_en;
    zh[`fq${n}_q`] = f.q_zh; zh[`fq${n}_a`] = f.a_zh;
  });

  return { en, zh };
}

function renderClientScript(data, initialCategorySlug = null) {
  const i18n = buildI18nPayload(data);
  const waNum = cfg(data, 'whatsapp_number', 'en', '').replace(/[^\d]/g, '');
  const emailDisplay = cfg(data, 'inquiry_email', 'en', '');

  const specsBySlug = {};
  for (const cat of data.categories) {
    specsBySlug[cat.slug] = data.products
      .filter((p) => p.category_slug === cat.slug)
      .map((p) => [
        p.sku_code,
        p.name_en,
        p.name_zh,
        p.gsm,
        p.sizes,
        p.sheets_per_pack,
        p.packs_per_carton,
        p.moq_en,
        p.moq_zh,
        p.features_en,
        p.features_zh
      ]);
  }

  return `
  <script>
    const SITE_META = {
      whatsappNumber: ${JSON.stringify(waNum)},
      inquiryEmail: ${JSON.stringify(emailDisplay)},
      pagePath: window.location.pathname
    };
    const SPECS = ${safeJson(specsBySlug)};
    const I18N = ${safeJson(i18n)};

    let lang = (function() {
      try { return localStorage.getItem('qs_lang') === 'zh' ? 'zh' : 'en'; } catch (e) { return 'en'; }
    })();
    let activeSlug = ${JSON.stringify(initialCategorySlug || data.categories[0]?.slug || '')};

    function trackEvent(name, params) {
      if (typeof window.gtag === 'function') {
        try { window.gtag('event', name, params || {}); } catch (e) {}
      }
    }

    function renderSpecs(slug) {
      const table = document.getElementById('specTable');
      if (!table || !SPECS[slug]) return;
      activeSlug = slug;
      document.querySelectorAll('#specTabs .tab-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.slug === slug);
      });
      const h = I18N[lang].th;
      const cta = lang === 'zh' ? '询价' : 'Quote';
      table.innerHTML = \`
        <thead><tr>\${h.map(x => \`<th>\${x}</th>\`).join('')}</tr></thead>
        <tbody>
          \${SPECS[slug].map(r => {
            const primaryName = lang === 'zh' ? r[2] : r[1];
            const subName = lang === 'zh' ? r[1] : r[2];
            const moqVal = lang === 'zh' ? r[8] : r[7];
            const featVal = lang === 'zh' ? r[10] : r[9];
            const ctx = (r[0] + ' · ' + r[1] + ' (' + r[2] + ')').replace(/'/g, "\\'");
            return \`
              <tr>
                <td class="td-code mono">\${r[0]}</td>
                <td>
                  <span class="td-name-main">\${primaryName}</span>
                  <span class="td-name-sub">\${subName}</span>
                </td>
                <td class="mono" style="color:var(--graphite);font-weight:600;white-space:nowrap;">\${r[3]}</td>
                <td class="mono" style="white-space:nowrap;">\${r[4]}</td>
                <td class="mono" style="white-space:nowrap;">\${r[5]}</td>
                <td class="mono" style="white-space:nowrap;">\${r[6]}</td>
                <td class="mono" style="white-space:nowrap;color:var(--blue);font-weight:500;">\${moqVal}</td>
                <td>\${featVal}</td>
                <td style="text-align:right;padding-right:0;"><button class="td-btn" onclick="openModal('\${ctx}')">\${cta}</button></td>
              </tr>
            \`;
          }).join('')}
        </tbody>
      \`;
    }

    function setLang(l) {
      lang = l;
      try { localStorage.setItem('qs_lang', l); } catch (e) {}
      document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en';
      const btnEn = document.getElementById('btnEn');
      const btnZh = document.getElementById('btnZh');
      if (btnEn) btnEn.classList.toggle('active', l === 'en');
      if (btnZh) btnZh.classList.toggle('active', l === 'zh');
      document.querySelectorAll('[data-i18n]').forEach(el => {
        const k = el.getAttribute('data-i18n');
        if (I18N[l] && I18N[l][k] !== undefined) el.textContent = I18N[l][k];
      });
      if (activeSlug) renderSpecs(activeSlug);
    }

    function toggleMobileMenu() {
      const drawer = document.getElementById('mobileDrawer');
      const open = drawer.classList.toggle('open');
      document.getElementById('menuBtn').setAttribute('aria-expanded', open ? 'true' : 'false');
      document.getElementById('menuIconOpen').style.display = open ? 'none' : 'block';
      document.getElementById('menuIconClose').style.display = open ? 'block' : 'none';
    }
    function closeMobileMenu() {
      const drawer = document.getElementById('mobileDrawer');
      if (!drawer) return;
      drawer.classList.remove('open');
      document.getElementById('menuBtn').setAttribute('aria-expanded', 'false');
      document.getElementById('menuIconOpen').style.display = 'block';
      document.getElementById('menuIconClose').style.display = 'none';
    }

    function openModal(ctx) {
      document.getElementById('modalCtx').textContent = ctx;
      document.getElementById('modalMsg').value = lang === 'zh'
        ? \`向海宁骐盛新材料咨询 \${ctx} 的 FOB 批发报价、MOQ 与寄样政策：\`
        : \`Requesting wholesale FOB/CIF quote & sample terms from Haining Qisheng New Material for \${ctx}: \`;
      const st = document.getElementById('modalStatus');
      if (st) { st.className = 'form-status'; st.innerHTML = ''; }
      document.getElementById('modal').classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function closeModal() {
      document.getElementById('modal').classList.remove('open');
      document.body.style.overflow = '';
    }

    function buildWhatsAppUrl(text) {
      if (!SITE_META.whatsappNumber) return null;
      return 'https://wa.me/' + SITE_META.whatsappNumber + '?text=' + encodeURIComponent(text);
    }

    function openDirectWhatsApp(subject) {
      const msg = lang === 'zh'
        ? \`您好海宁骐盛外贸团队，我想咨询：\${subject}\`
        : \`Hello Haining Qisheng Export Team, I would like to inquire about: \${subject}\`;
      const url = buildWhatsAppUrl(msg);
      trackEvent('contact_whatsapp', { subject });
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        alert(lang === 'zh'
          ? '尚未在飞书后台《网站全局与收件配置表》填写 whatsapp_number。填好后点击此按钮将直接跳转到您的 WhatsApp 对话！'
          : 'WhatsApp number is not yet configured in Feishu SiteConfig (whatsapp_number). Please submit via the inquiry form.');
        openModal(subject);
      }
    }

    function collectFormData(prefix) {
      const form = document.getElementById(prefix === 'modal' ? 'modalForm' : 'contactForm');
      const fd = new FormData(form);
      return {
        name: String(fd.get('name') || '').trim(),
        company: String(fd.get('company') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        country_port: String(fd.get('country_port') || '').trim(),
        whatsapp: String(fd.get('whatsapp') || '').trim(),
        volume: String(fd.get('volume') || 'Wholesale / Sample Inquiry').trim(),
        message: String(fd.get('message') || '').trim(),
        source_page: window.location.pathname,
        lang
      };
    }

    async function submitInquiryForm(e, prefix) {
      e.preventDefault();
      const form = e.target;
      const btn = form.querySelector('button[type="submit"]');
      const statusBox = document.getElementById(prefix === 'modal' ? 'modalStatus' : 'contactStatus');
      const payload = collectFormData(prefix);
      btn.disabled = true;
      const origText = btn.textContent;
      btn.textContent = lang === 'zh' ? '正在提交...' : 'Submitting...';
      statusBox.className = 'form-status';
      statusBox.innerHTML = '';

      try {
        const res = await fetch('/api/inquiry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (!res.ok || !result.ok) throw new Error(result.error || 'Submission failed');

        trackEvent('generate_lead', { source_page: payload.source_page, volume: payload.volume });
        const waBtn = result.whatsappUrl
          ? \`<div style="margin-top:10px;"><a href="\${result.whatsappUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-sm">\${lang === 'zh' ? '一键同步发到我们的 WhatsApp →' : 'Send Directly to Our WhatsApp →'}</a></div>\`
          : '';
        statusBox.className = 'form-status ok';
        statusBox.innerHTML = (lang === 'zh'
          ? \`<strong>询盘已提交成功！</strong> 已自动记录至海宁骐盛飞书后台并路由至指定外贸邮箱（\${result.routedEmail || '待配置'}）。\`
          : \`<strong>Inquiry received!</strong> Your request has been logged and routed to our export team (\${result.routedEmail || 'Export Desk'}).\`) + waBtn;
        form.reset();
      } catch (err) {
        statusBox.className = 'form-status err';
        statusBox.textContent = lang === 'zh'
          ? '提交失败，请稍后重试或直接点击 WhatsApp 联系我们：' + err.message
          : 'Could not submit inquiry right now. Please try again or contact us via WhatsApp: ' + err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = origText;
      }
    }

    function submitAndOpenWhatsApp(prefix) {
      const payload = collectFormData(prefix);
      if (!payload.message) {
        alert(lang === 'zh' ? '请先填写您想咨询的型号或需求' : 'Please enter your target SKU or inquiry details first.');
        return;
      }
      // Log silently in background so Feishu + Email also receive a copy
      try {
        fetch('/api/inquiry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, channel: 'whatsapp_direct' }),
          keepalive: true
        }).catch(() => {});
      } catch (e) {}

      const waText = [
        '[Haining Qisheng Website Inquiry]',
        payload.name ? 'Name: ' + payload.name : '',
        payload.company ? 'Company: ' + payload.company : '',
        payload.country_port ? 'Country/Port: ' + payload.country_port : '',
        payload.email ? 'Email: ' + payload.email : '',
        payload.volume ? 'Volume: ' + payload.volume : '',
        'Details: ' + payload.message
      ].filter(Boolean).join('\\n');

      const url = buildWhatsAppUrl(waText);
      trackEvent('contact_whatsapp', { from: prefix });
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        alert(lang === 'zh'
          ? '请先在飞书《网站全局与收件配置表》填写 whatsapp_number（纯数字含国码，如 8613800138000），即可一键将消息直发到您的 WhatsApp！'
          : 'WhatsApp number is not configured yet in Feishu SiteConfig.');
      }
    }

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { closeModal(); closeMobileMenu(); }
    });

    setLang(lang);
  </script>`;
}

function renderDocument({ data, title, description, keywords, canonicalPath, jsonLd, bodyHtml, initialCategorySlug = null }) {
  const siteUrl = cfg(data, 'site_url', 'en', 'https://YOUR-DOMAIN.com').replace(/\/+$/, '');
  const hasRealDomain = !siteUrl.includes('YOUR-DOMAIN');
  const ogImg = hasRealDomain ? `${siteUrl}/og-share.jpg` : '/og-share.jpg';
  const canonicalTag = hasRealDomain ? `<link rel="canonical" href="${esc(siteUrl + canonicalPath)}" />` : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="keywords" content="${esc(keywords)}" />
  <meta name="robots" content="index, follow" />
  ${canonicalTag}
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Haining Qisheng New Material Co., Ltd." />
  <meta property="og:title" content="${esc(cfg(data, 'og_title', 'en', title))}" />
  <meta property="og:description" content="${esc(cfg(data, 'og_desc', 'en', description))}" />
  <meta property="og:image" content="${esc(ogImg)}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:locale" content="en_US" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(cfg(data, 'og_title', 'en', title))}" />
  <meta name="twitter:description" content="${esc(cfg(data, 'og_desc', 'en', description))}" />
  <meta name="twitter:image" content="${esc(ogImg)}" />
  <link rel="alternate" type="text/plain" title="LLMs.txt — Machine-Readable Catalog" href="/llms.txt" />
  <script type="application/ld+json">
  ${safeJson(jsonLd)}
  </script>
  ${buildAnalyticsSnippet(data)}
  <style>${SHARED_CSS}</style>
</head>
<body>
  ${renderHeader(data, canonicalPath)}
  ${bodyHtml}
  ${renderFooterAndModal(data)}
  ${renderClientScript(data, initialCategorySlug)}
</body>
</html>`;
}

function buildHomepage(data) {
  const siteUrl = cfg(data, 'site_url', 'en', 'https://YOUR-DOMAIN.com').replace(/\/+$/, '');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': '#organization',
        name: 'Haining Qisheng New Material Co., Ltd.',
        alternateName: '海宁骐盛新材料有限公司',
        description: `Direct Chinese manufacturer and B2B wholesale exporter of ${data.meta.total_skus} standardized A4 and A3 cut-sheet printing media grades: single and double-sided glossy photo paper, matte and light-glossy inkjet paper, heavyweight matte inkjet cardstock, C2S matte coated art paper (couche), self-adhesive sticker paper, 250g gold/silver metallic pearl photo paper, and 80g multi-purpose paper.`,
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Haining',
          addressRegion: 'Zhejiang',
          addressCountry: 'CN'
        },
        areaServed: 'Worldwide'
      },
      {
        '@type': 'ItemList',
        '@id': '#catalog',
        name: `Haining Qisheng New Material — ${data.meta.total_skus} Standard A4/A3 Cut-Sheet Wholesale Product Lines`,
        numberOfItems: data.categories.length,
        itemListElement: data.categories.map((cat, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: `${cat.name_en} (${cat.sku_count} SKUs)`,
          description: cat.seo_desc,
          url: `${siteUrl}/products/${cat.slug}/`
        }))
      },
      {
        '@type': 'FAQPage',
        '@id': '#faq-schema',
        mainEntity: data.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q_en,
          acceptedAnswer: { '@type': 'Answer', text: f.a_en }
        }))
      }
    ]
  };

  const categoryCardsHtml = data.categories
    .map(
      (cat) => `
        <a href="/products/${esc(cat.slug)}/" class="cat-item">
          <div class="cat-img"><img src="${esc(cat.image)}" alt="${esc(cat.name_en)}" loading="lazy" /></div>
          <div class="cat-meta">
            <span class="cat-title" data-i18n="cat_${esc(cat.slug)}_t">${esc(cat.name_en)}</span>
            <span class="cat-gsm mono">${esc(cat.gsm_range)} · ${cat.sku_count} SKUs</span>
          </div>
          <div class="cat-foot">
            <span data-i18n="cat_${esc(cat.slug)}_s">${esc(cat.summary_en)}</span>
            <span class="cat-arrow">→</span>
          </div>
        </a>`
    )
    .join('\n');

  const tabsHtml = data.categories
    .map(
      (cat, i) => `
          <button class="tab-btn${i === 0 ? ' active' : ''}" data-slug="${esc(cat.slug)}" onclick="renderSpecs('${esc(cat.slug)}')">
            <span data-i18n="tab_${esc(cat.slug)}">${esc(cat.tab_en)}</span><span class="tab-count mono">${cat.sku_count}</span>
          </button>`
    )
    .join('\n');

  const faqHtml = data.faqs
    .map(
      (f, i) => `
        <details class="faq-item"${i < 2 ? ' open' : ''}>
          <summary><span><span class="faq-idx mono">Q${i + 1}</span><span data-i18n="fq${i + 1}_q">${esc(f.q_en)}</span></span><span class="faq-plus">+</span></summary>
          <p data-i18n="fq${i + 1}_a">${esc(f.a_en)}</p>
        </details>`
    )
    .join('\n');

  const emailVal = cfg(data, 'inquiry_email', 'en');
  const waDisplay = cfg(data, 'whatsapp_display', 'en');
  const waNum = cfg(data, 'whatsapp_number', 'en');
  const emailRow = emailVal.includes('@')
    ? `<a href="mailto:${esc(emailVal)}" class="mono">${esc(emailVal)}</a>`
    : `<strong class="mono" data-i18n="cd_mail">${esc(emailVal)}</strong>`;
  const waRow = waNum
    ? `<a href="https://wa.me/${esc(waNum)}" target="_blank" rel="noopener noreferrer" class="mono">${esc(waDisplay || '+' + waNum)}</a>`
    : `<strong class="mono" data-i18n="cd_wa">${esc(waDisplay)}</strong>`;

  const bodyHtml = `
  <!-- 00 / HERO (Restrained Header + Full-Bleed High-Impact Visual Banner) -->
  <section id="top" class="hero">
    <div class="container">
      <div class="hero-top">
        <div class="hero-lead">
          <span class="index-tag mono" data-i18n="h_tag">${esc(cfg(data, 'hero_tag', 'en'))}</span>
          <h1 data-i18n="h_title">${esc(cfg(data, 'hero_title', 'en'))}</h1>
          <p class="hero-sub mono" data-i18n="h_desc">${esc(cfg(data, 'hero_sub', 'en'))}</p>
        </div>
        <div class="hero-actions">
          <button class="btn btn-blue btn-sm" onclick="openModal('Free A4/A3 Sample Pack')" data-i18n="h_b1">${esc(cfg(data, 'hero_btn1', 'en'))}</button>
          <a href="#specs" class="btn btn-line btn-sm" data-i18n="h_b2">${esc(cfg(data, 'hero_btn2', 'en'))}</a>
        </div>
      </div>
    </div>

    <div class="hero-frame">
      <img src="/images/hero-sheets.jpg" alt="Haining Qisheng A4 and A3 glossy photo paper, matte cardstock, pearl sheets and OEM boxes" />
    </div>

    <div class="container">
      <div class="spec-ledger">
        <div class="ledger-cell"><div class="ledger-k mono" data-i18n="l1_k">${esc(cfg(data, 'ledger1_k', 'en'))}</div><div class="ledger-v" data-i18n="l1_v">${esc(cfg(data, 'ledger1_v', 'en'))}</div></div>
        <div class="ledger-cell"><div class="ledger-k mono" data-i18n="l2_k">${esc(cfg(data, 'ledger2_k', 'en'))}</div><div class="ledger-v mono" data-i18n="l2_v">${esc(cfg(data, 'ledger2_v', 'en'))}</div></div>
        <div class="ledger-cell"><div class="ledger-k mono" data-i18n="l3_k">${esc(cfg(data, 'ledger3_k', 'en'))}</div><div class="ledger-v" data-i18n="l3_v">${esc(cfg(data, 'ledger3_v', 'en'))}</div></div>
        <div class="ledger-cell"><div class="ledger-k mono" data-i18n="l4_k">${esc(cfg(data, 'ledger4_k', 'en'))}</div><div class="ledger-v" data-i18n="l4_v">${esc(cfg(data, 'ledger4_v', 'en'))}</div></div>
      </div>
    </div>
  </section>

  <!-- 01 / PORTFOLIO -->
  <section id="portfolio" class="sec sec-silver">
    <div class="container swiss-layout">
      <div class="sec-rail">
        <span class="sec-num mono">01 / PORTFOLIO</span>
        <h2 data-i18n="p_h">${esc(cfg(data, 'portfolio_h', 'en'))}</h2>
        <p data-i18n="p_d">${esc(cfg(data, 'portfolio_d', 'en'))}</p>
      </div>
      <div class="cat-grid">
        ${categoryCardsHtml}
        <a href="#oem" class="cat-item">
          <div class="cat-img"><img src="/images/cat-oem.jpg" alt="OEM custom boxes, foil pouches and export cartons" loading="lazy" /></div>
          <div class="cat-meta">
            <span class="cat-title" data-i18n="c6_t">${esc(cfg(data, 'oem_card_t', 'en'))}</span>
            <span class="cat-gsm mono">OEM / Private Label</span>
          </div>
          <div class="cat-foot">
            <span data-i18n="c6_s">${esc(cfg(data, 'oem_card_s', 'en'))}</span>
            <span class="cat-arrow">→</span>
          </div>
        </a>
      </div>
    </div>
  </section>

  <!-- 02 / FULL SKU CATALOG -->
  <section id="specs" class="sec">
    <div class="container swiss-layout">
      <div class="sec-rail">
        <span class="sec-num mono">02 / CATALOG</span>
        <h2 data-i18n="s_h">${esc(cfg(data, 'catalog_h', 'en'))}</h2>
        <p data-i18n="s_d">${esc(cfg(data, 'catalog_d', 'en'))}</p>
      </div>
      <div>
        <div class="tab-bar" id="specTabs">
          ${tabsHtml}
        </div>
        <div class="table-wrap"><table id="specTable"></table></div>
        <div class="table-note">
          <span data-i18n="s_note">${esc(cfg(data, 'catalog_note', 'en'))}</span>
          <button class="btn btn-line btn-sm" onclick="openModal('Full ${data.meta.total_skus}-SKU FOB Wholesale Price List')" data-i18n="s_pdf">Request Full FOB Price List</button>
        </div>
      </div>
    </div>
  </section>

  <!-- 03 / OEM & PACKING -->
  <section id="oem" class="sec sec-silver">
    <div class="container swiss-layout">
      <div class="sec-rail">
        <span class="sec-num mono">03 / OEM &amp; PACKING</span>
        <h2 data-i18n="e_h">${esc(cfg(data, 'oem_h', 'en'))}</h2>
        <p data-i18n="e_d">${esc(cfg(data, 'oem_d', 'en'))}</p>
      </div>
      <div class="eng-box">
        <div class="eng-media"><img src="/images/oem-backlogo.jpg" alt="OEM A4 20-sheet photo paper retail pouch with custom color insert sheet, back-logo watermark sheet and export cartons" loading="lazy" /></div>
        <div>
          <div class="eng-row"><div class="eng-idx mono">01</div><div><strong data-i18n="l1_t">${esc(cfg(data, 'oem_1_t', 'en'))}</strong><span data-i18n="l1_d">${esc(cfg(data, 'oem_1_d', 'en'))}</span></div></div>
          <div class="eng-row"><div class="eng-idx mono">02</div><div><strong data-i18n="l2_t">${esc(cfg(data, 'oem_2_t', 'en'))}</strong><span data-i18n="l2_d">${esc(cfg(data, 'oem_2_d', 'en'))}</span></div></div>
          <div class="eng-row"><div class="eng-idx mono">03</div><div><strong data-i18n="l3_t">${esc(cfg(data, 'oem_3_t', 'en'))}</strong><span data-i18n="l3_d">${esc(cfg(data, 'oem_3_d', 'en'))}</span></div></div>
          <div class="eng-row"><div class="eng-idx mono">04</div><div><strong data-i18n="l4_t">${esc(cfg(data, 'oem_4_t', 'en'))}</strong><span data-i18n="l4_d">${esc(cfg(data, 'oem_4_d', 'en'))}</span></div></div>
          <div class="eng-row"><div class="eng-idx mono">05</div><div><strong data-i18n="l5_t">${esc(cfg(data, 'oem_5_t', 'en'))}</strong><span data-i18n="l5_d">${esc(cfg(data, 'oem_5_d', 'en'))}</span></div></div>
        </div>
      </div>
    </div>
  </section>

  <!-- 04 / FACTORY 2x2 GALLERY -->
  <section id="manufacturing" class="sec">
    <div class="container swiss-layout">
      <div class="sec-rail">
        <span class="sec-num mono">04 / FACTORY</span>
        <h2 data-i18n="m_h">${esc(cfg(data, 'factory_h', 'en'))}</h2>
        <p data-i18n="m_d">${esc(cfg(data, 'factory_d', 'en'))}</p>
      </div>
      <div>
        <div class="two-up">
          <div class="gallery-card"><img src="/images/factory-coating.jpg" alt="Specialty paper coating line at Haining Qisheng" loading="lazy" /><strong data-i18n="g1_t">${esc(cfg(data, 'fac_g1_t', 'en'))}</strong><span data-i18n="g1_d">${esc(cfg(data, 'fac_g1_d', 'en'))}</span></div>
          <div class="gallery-card"><img src="/images/factory-sheeting.jpg" alt="Automated A4 and A3 precision cut-sheet sheeting and stacking workshop" loading="lazy" /><strong data-i18n="g2_t">${esc(cfg(data, 'fac_g2_t', 'en'))}</strong><span data-i18n="g2_d">${esc(cfg(data, 'fac_g2_d', 'en'))}</span></div>
          <div class="gallery-card"><img src="/images/factory-qc-lab.jpg" alt="Paper quality control lab with digital thickness micrometer, glossmeter and CMYK calibration charts" loading="lazy" /><strong data-i18n="g3_t">${esc(cfg(data, 'fac_g3_t', 'en'))}</strong><span data-i18n="g3_d">${esc(cfg(data, 'fac_g3_d', 'en'))}</span></div>
          <div class="gallery-card"><img src="/images/factory-export.jpg" alt="Shrink-wrapped export master cartons on wooden pallets ready for container loading" loading="lazy" /><strong data-i18n="g4_t">${esc(cfg(data, 'fac_g4_t', 'en'))}</strong><span data-i18n="g4_d">${esc(cfg(data, 'fac_g4_d', 'en'))}</span></div>
        </div>
        <div class="fcl-list">
          <div class="fcl-item"><span data-i18n="f1_k">${esc(cfg(data, 'fact_1_k', 'en'))}</span><strong data-i18n="f1_v">${esc(cfg(data, 'fact_1_v', 'en'))}</strong></div>
          <div class="fcl-item"><span data-i18n="f2_k">${esc(cfg(data, 'fact_2_k', 'en'))}</span><strong class="mono" data-i18n="f2_v">${esc(cfg(data, 'fact_2_v', 'en'))}</strong></div>
          <div class="fcl-item"><span data-i18n="f3_k">${esc(cfg(data, 'fact_3_k', 'en'))}</span><strong data-i18n="f3_v">${esc(cfg(data, 'fact_3_v', 'en'))}</strong></div>
          <div class="fcl-item"><span data-i18n="f4_k">${esc(cfg(data, 'fact_4_k', 'en'))}</span><strong data-i18n="f4_v">${esc(cfg(data, 'fact_4_v', 'en'))}</strong></div>
        </div>
      </div>
    </div>
  </section>

  <!-- 05 / PROCUREMENT FAQ -->
  <section id="faq" class="sec sec-silver">
    <div class="container swiss-layout">
      <div class="sec-rail">
        <span class="sec-num mono">05 / FAQ</span>
        <h2 data-i18n="faq_h">${esc(cfg(data, 'faq_h', 'en'))}</h2>
        <p data-i18n="faq_d">${esc(cfg(data, 'faq_d', 'en'))}</p>
      </div>
      <div class="faq-list">${faqHtml}</div>
    </div>
  </section>

  <!-- 06 / SAMPLES & DIRECT INQUIRY -->
  <section id="contact" class="sec" style="border-bottom:none;">
    <div class="container swiss-layout">
      <div class="sec-rail">
        <span class="sec-num mono">06 / INQUIRY</span>
        <h2 data-i18n="ct_h">${esc(cfg(data, 'contact_h', 'en'))}</h2>
        <p data-i18n="ct_d">${esc(cfg(data, 'contact_d', 'en'))}</p>
      </div>
      <div class="contact-grid">
        <div>
          <div class="coord-row"><span data-i18n="cd_co">Company</span><strong data-i18n="cd_co_v">Haining Qisheng New Material Co., Ltd.</strong></div>
          <div class="coord-row"><span data-i18n="cd_loc">Location</span><strong data-i18n="cd_loc_v">${esc(cfg(data, 'company_loc', 'en'))}</strong></div>
          <div class="coord-row"><span data-i18n="cd_port">Nearest Ports</span><strong data-i18n="cd_port_v">${esc(cfg(data, 'company_ports', 'en'))}</strong></div>
          <div class="coord-row"><span>Export Email</span>${emailRow}</div>
          <div class="coord-row"><span>WhatsApp / Tel</span>${waRow}</div>
          <p style="margin-top:20px;font-size:12.5px;color:var(--slate-muted);" data-i18n="cd_note">${esc(cfg(data, 'contact_note', 'en'))}</p>
        </div>

        <form id="contactForm" onsubmit="submitInquiryForm(event, 'contact')">
          <div class="form-2">
            <div class="field"><label data-i18n="fm_n">Name *</label><input name="name" required placeholder="David Miller" /></div>
            <div class="field"><label data-i18n="fm_c">Company *</label><input name="company" required placeholder="Company name" /></div>
          </div>
          <div class="form-2">
            <div class="field"><label data-i18n="fm_e">Business Email *</label><input name="email" type="email" required placeholder="name@company.com" /></div>
            <div class="field"><label data-i18n="fm_p">Country / Port *</label><input name="country_port" required placeholder="Germany / Hamburg" /></div>
          </div>
          <div class="form-2">
            <div class="field"><label>WhatsApp / Tel</label><input name="whatsapp" placeholder="+49 / +1 / +52 ..." /></div>
            <div class="field">
              <label data-i18n="fm_v">Order Volume *</label>
              <select name="volume">
                <option>Trial Wholesale Order (Cartons)</option>
                <option>LCL / Pallet Order</option>
                <option>1 × 20GP Container</option>
                <option>1 × 40HQ Container</option>
                <option>OEM Custom Packaging Order</option>
              </select>
            </div>
          </div>
          <div class="field"><label data-i18n="fm_m">Target SKUs / Size (A4/A3) / Sample Request *</label><textarea name="message" required rows="3" placeholder="e.g. QS-GP230 230g A4 glossy, QS-DGP270 double-sided, QS-MA200 matte art, QS-PR250 pearl, color insert / back-logo..."></textarea></div>
          <div class="form-actions">
            <button type="submit" class="btn btn-blue" data-i18n="fm_b">Submit Wholesale Inquiry</button>
            <button type="button" class="btn btn-wa" onclick="submitAndOpenWhatsApp('contact')" data-i18n="btn_wa_send">Send via WhatsApp</button>
          </div>
          <div id="contactStatus" class="form-status"></div>
        </form>
      </div>
    </div>
  </section>`;

  return renderDocument({
    data,
    title: 'Haining Qisheng New Material Co., Ltd. — Wholesale Cut-Sheet Photo Paper & Coated Printing Media',
    description: `Haining Qisheng New Material Co., Ltd. is a Chinese factory supplying ${data.meta.total_skus} wholesale A4 & A3 cut-sheet grades: single & double-sided glossy photo paper (120–300g), matte & light-glossy inkjet paper, 200–300g matte cardstock, C2S matte coated art paper (couche), self-adhesive sticker paper, and 250g gold/silver metallic pearl sheets.`,
    keywords: 'Haining Qisheng New Material, glossy photo paper wholesale, double-sided photo paper A4 A3, matte coated inkjet paper, heavyweight matte inkjet cardstock, C2S matte coated art paper, couche paper supplier China, self-adhesive photo sticker paper, metallic pearl inkjet paper, OEM photo paper manufacturer',
    canonicalPath: '/',
    jsonLd,
    bodyHtml,
    initialCategorySlug: data.categories[0]?.slug
  });
}

function buildCategoryPage(data, cat) {
  const siteUrl = cfg(data, 'site_url', 'en', 'https://YOUR-DOMAIN.com').replace(/\/+$/, '');
  const catProducts = data.products.filter((p) => p.category_slug === cat.slug);
  const siblings = data.categories.filter((c) => c.slug !== cat.slug);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: cat.name_en, item: `${siteUrl}/products/${cat.slug}/` }
        ]
      },
      {
        '@type': 'ItemList',
        name: `${cat.name_en} — Haining Qisheng New Material Co., Ltd.`,
        description: cat.seo_desc,
        numberOfItems: catProducts.length,
        itemListElement: catProducts.map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'Product',
            sku: p.sku_code,
            name: p.name_en,
            brand: { '@type': 'Brand', name: 'Haining Qisheng New Material Co., Ltd.' },
            description: `${p.gsm} ${p.sizes} (${p.sheets_per_pack} sheets/pack, ${p.packs_per_carton} packs/carton). ${p.features_en}. MOQ: ${p.moq_en}.`
          }
        }))
      }
    ]
  };

  const bodyHtml = `
  <section class="sub-hero">
    <div class="container">
      <div class="crumb mono">
        <a href="/">HOME</a><span>/</span><span>PRODUCTS</span><span>/</span><span style="color:var(--blue);">${esc(cat.slug.toUpperCase())}</span>
      </div>
      <div class="sub-hero-grid">
        <div>
          <span class="index-tag mono">HAINING QISHENG · ${esc(cat.gsm_range)} · ${cat.sku_count} STANDARD SKUS</span>
          <h1 data-i18n="cat_${esc(cat.slug)}_t">${esc(cat.name_en)}</h1>
          <p data-i18n="cat_${esc(cat.slug)}_s">${esc(cat.summary_en)}</p>
          <p style="font-size:13px;color:var(--slate-muted);">${esc(cat.seo_desc)}</p>
          <div class="hero-actions">
            <button class="btn btn-blue btn-sm" onclick="openModal('${esc(cat.name_en)} — Sample &amp; FOB Quote')" data-i18n="h_b1">${esc(cfg(data, 'hero_btn1', 'en'))}</button>
            <button class="btn btn-wa btn-sm" onclick="openDirectWhatsApp('${esc(cat.name_en)} Wholesale Quote')">WhatsApp</button>
            <a href="/" class="btn btn-line btn-sm" data-i18n="back_home">← Back to Full Catalog</a>
          </div>
        </div>
        <div class="sub-hero-img">
          <img src="${esc(cat.image)}" alt="${esc(cat.name_en)}" />
        </div>
      </div>
    </div>
  </section>

  <section class="sec-compact">
    <div class="container">
      <span class="sec-num mono">SPECIFICATION TABLE · ${cat.sku_count} GRADES</span>
      <div class="table-wrap"><table id="specTable"></table></div>
      <div class="table-note">
        <span data-i18n="s_note">${esc(cfg(data, 'catalog_note', 'en'))}</span>
        <button class="btn btn-blue btn-sm" onclick="openModal('${esc(cat.name_en)} — Full Carton &amp; FOB Sheet')" data-i18n="s_pdf">Request Full FOB Price List</button>
      </div>
    </div>
  </section>

  <section class="sec-compact sec-silver" style="border-bottom:none;">
    <div class="container">
      <span class="sec-num mono">OTHER PRODUCT LINES</span>
      <h2 style="margin:0 0 22px;font-size:21px;font-weight:600;" data-i18n="other_lines">Explore Other Product Lines</h2>
      <div class="sibling-grid">
        ${siblings
          .map(
            (s) => `
          <a href="/products/${esc(s.slug)}/" class="sibling-card">
            <strong data-i18n="cat_${esc(s.slug)}_t">${esc(s.name_en)}</strong>
            <span class="mono">${esc(s.gsm_range)} · ${s.sku_count} SKUs →</span>
          </a>`
          )
          .join('')}
      </div>
    </div>
  </section>`;

  return renderDocument({
    data,
    title: cat.seo_title,
    description: cat.seo_desc,
    keywords: cat.seo_keywords,
    canonicalPath: `/products/${cat.slug}/`,
    jsonLd,
    bodyHtml,
    initialCategorySlug: cat.slug
  });
}

function buildPrivacyPolicyPage(data) {
  const emailVal = cfg(data, 'inquiry_email', 'en');
  const bodyHtml = `
  <section class="sec-compact" style="border-bottom:none;">
    <div class="container" style="max-width:860px;">
      <div class="crumb mono" style="padding-top:0;margin-bottom:20px;">
        <a href="/">HOME</a><span>/</span><span style="color:var(--blue);">PRIVACY POLICY</span>
      </div>
      <h1 style="margin:0 0 12px;font-size:28px;font-weight:600;">Privacy Policy · 隐私政策</h1>
      <p class="mono" style="font-size:12px;color:var(--slate-muted);margin-bottom:32px;">Effective Date: 2026-12-06 · Haining Qisheng New Material Co., Ltd. (海宁骐盛新材料有限公司)</p>

      <h3 style="font-size:16px;margin:24px 0 8px;">1. Business Inquiry Data We Collect</h3>
      <p style="font-size:14px;color:var(--steel);line-height:1.75;">When you submit a B2B wholesale quote or sample request on this website, we collect only the business contact details you voluntarily provide: your name, company name, business email address, destination country/port, WhatsApp/telephone number, estimated order volume, and product inquiry message.</p>

      <h3 style="font-size:16px;margin:24px 0 8px;">2. How We Use Your Information</h3>
      <p style="font-size:14px;color:var(--steel);line-height:1.75;">Your inquiry details are used strictly to prepare FOB/CIF quotations, arrange A4/A3 print-test samples, coordinate OEM packaging specifications, and communicate regarding wholesale export orders. We never sell, rent, or trade your business contact information to third parties.</p>

      <h3 style="font-size:16px;margin:24px 0 8px;">3. Data Storage &amp; Security</h3>
      <p style="font-size:14px;color:var(--steel);line-height:1.75;">Submitted inquiries are transmitted over HTTPS and securely routed to Haining Qisheng New Material Co., Ltd.'s internal CRM records and export sales mailbox (${esc(emailVal)}). You may request deletion or correction of your contact records at any time by emailing our export team.</p>

      <h3 style="font-size:16px;margin:24px 0 8px;">4. 中文简明说明</h3>
      <p style="font-size:14px;color:var(--steel);line-height:1.75;">海宁骐盛新材料有限公司仅将您在询盘表单中主动填写的姓名、公司名、邮箱、目的港、WhatsApp 与采购需求用于外贸报价、寄样与订单沟通，绝不向任何无关第三方出售或泄露您的信息。</p>

      <div style="margin-top:32px;">
        <a href="/" class="btn btn-line btn-sm" data-i18n="back_home">← Back to Full Catalog</a>
      </div>
    </div>
  </section>`;

  return renderDocument({
    data,
    title: 'Privacy Policy | Haining Qisheng New Material Co., Ltd.',
    description: 'B2B wholesale inquiry privacy policy of Haining Qisheng New Material Co., Ltd.',
    keywords: 'Haining Qisheng New Material privacy policy, B2B inquiry data protection',
    canonicalPath: '/privacy-policy/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Privacy Policy — Haining Qisheng New Material Co., Ltd.'
    },
    bodyHtml
  });
}

function buildRobotsTxt(data) {
  const siteUrl = cfg(data, 'site_url', 'en', 'https://YOUR-DOMAIN.com').replace(/\/+$/, '');
  const sitemapLine = siteUrl.includes('YOUR-DOMAIN')
    ? `# Sitemap: ${siteUrl}/sitemap.xml`
    : `Sitemap: ${siteUrl}/sitemap.xml`;
  return `# Robots.txt — Haining Qisheng New Material Co., Ltd.
# Explicitly allows major search engines and AI search/answer crawlers (GEO)

User-agent: *
Allow: /
Disallow: /api/

User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Claude-SearchBot
Allow: /

${sitemapLine}
`;
}

function buildSitemapXml(data) {
  const siteUrl = cfg(data, 'site_url', 'en', 'https://YOUR-DOMAIN.com').replace(/\/+$/, '');
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: `${siteUrl}/`, priority: '1.0', freq: 'weekly' },
    ...data.categories.map((c) => ({ loc: `${siteUrl}/products/${c.slug}/`, priority: '0.9', freq: 'weekly' })),
    { loc: `${siteUrl}/privacy-policy/`, priority: '0.3', freq: 'yearly' }
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${esc(u.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.freq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
}

function buildLlmsTxt(data) {
  const siteUrl = cfg(data, 'site_url', 'en', 'https://YOUR-DOMAIN.com').replace(/\/+$/, '');
  const lines = [
    '# Haining Qisheng New Material Co., Ltd. (海宁骐盛新材料有限公司)',
    '',
    `> Direct Chinese manufacturer and wholesale exporter of ${data.meta.total_skus} A4 & A3 cut-sheet grades: glossy inkjet photo paper, matte & light-glossy inkjet paper, heavyweight inkjet cardstock, C2S matte coated art paper (couche), self-adhesive sticker paper, and 250g gold/silver metallic pearl photo paper. B2B wholesale, OEM private label, and LCL/FCL export supply only (no personal retail).`,
    '',
    '## Company Overview',
    '- **Company Name (EN):** Haining Qisheng New Material Co., Ltd.',
    '- **Company Name (CN):** 海宁骐盛新材料有限公司',
    `- **Location:** ${cfg(data, 'company_loc', 'en')}`,
    `- **Nearest Export Seaports:** ${cfg(data, 'company_ports', 'en')}`,
    '- **Pricing Policy:** Factory-direct B2B wholesale quotation only (no public retail prices)',
    `- **Standard Sheet Sizes:** A4 and A3 across all ${data.meta.total_skus} catalog SKUs`,
    `- **OEM Customization:** ${cfg(data, 'fact_3_v', 'en')}`,
    `- **Last Synced From Feishu Bitable:** ${data.meta.synced_at}`,
    '',
    `## Active Wholesale Product Catalog (${data.meta.total_skus} Standard Cut-Sheet SKUs)`,
    ''
  ];

  data.categories.forEach((cat, idx) => {
    const items = data.products.filter((p) => p.category_slug === cat.slug);
    lines.push(`### ${idx + 1}. ${cat.name_en} (${items.length} SKUs)`);
    lines.push(`- **Category URL:** ${siteUrl}/products/${cat.slug}/`);
    for (const p of items) {
      lines.push(
        `- \`${p.sku_code}\`: ${p.gsm} ${p.name_en} (${p.name_zh}) | ${p.sizes} | ${p.sheets_per_pack} shts/pk | ${p.packs_per_carton} pks/ctn | MOQ: ${p.moq_en} | ${p.features_en}`
      );
    }
    lines.push('');
  });

  lines.push('## Procurement FAQ');
  for (const f of data.faqs) {
    lines.push(`- **${f.q_en}** ${f.a_en}`);
  }
  lines.push('');
  return lines.join('\n');
}

function main() {
  if (!fs.existsSync(DATA_PATH)) {
    throw new Error(`Missing ${DATA_PATH}. Run "node scripts/sync-feishu.mjs" first.`);
  }
  const data = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));

  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });

  // Copy public/ images & og-share.jpg
  copyDir(PUB_DIR, DIST_DIR);

  // Build Homepage
  fs.writeFileSync(path.join(DIST_DIR, 'index.html'), buildHomepage(data), 'utf8');

  // Build 5 Category SEO Landing Pages
  for (const cat of data.categories) {
    const dir = path.join(DIST_DIR, 'products', cat.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), buildCategoryPage(data, cat), 'utf8');
  }

  // Build Privacy Policy
  const privDir = path.join(DIST_DIR, 'privacy-policy');
  fs.mkdirSync(privDir, { recursive: true });
  fs.writeFileSync(path.join(privDir, 'index.html'), buildPrivacyPolicyPage(data), 'utf8');

  // Build dynamic robots.txt, sitemap.xml, llms.txt
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), buildRobotsTxt(data), 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), buildSitemapXml(data), 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'llms.txt'), buildLlmsTxt(data), 'utf8');

  // Sync top-level llms.txt / robots.txt / sitemap.xml for git visibility
  fs.copyFileSync(path.join(DIST_DIR, 'robots.txt'), path.join(ROOT, 'robots.txt'));
  fs.copyFileSync(path.join(DIST_DIR, 'sitemap.xml'), path.join(ROOT, 'sitemap.xml'));
  fs.copyFileSync(path.join(DIST_DIR, 'llms.txt'), path.join(ROOT, 'llms.txt'));

  // Build-time asset integrity guard: verify every <img> src across all generated HTML pages exists in dist/
  const htmlFiles = [
    path.join(DIST_DIR, 'index.html'),
    ...data.categories.map((c) => path.join(DIST_DIR, 'products', c.slug, 'index.html')),
    path.join(DIST_DIR, 'privacy-policy', 'index.html')
  ];
  let checkedImgs = 0;
  for (const hf of htmlFiles) {
    const content = fs.readFileSync(hf, 'utf8');
    for (const m of content.matchAll(/<img[^>]+src="([^"]+)"/g)) {
      const src = m[1];
      if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) continue;
      const diskPath = path.join(DIST_DIR, src.replace(/^\/+/, ''));
      if (!fs.existsSync(diskPath) || fs.statSync(diskPath).size === 0) {
        throw new Error(`Broken image detected in ${path.relative(ROOT, hf)}: src="${src}"`);
      }
      checkedImgs++;
    }
  }

  const homeKb = Math.round(fs.statSync(path.join(DIST_DIR, 'index.html')).size / 1024);
  console.log(
    `[build] Built dist/ cleanly: Homepage (${homeKb} KB) + ${data.categories.length} Category Pages + Privacy Policy + robots.txt + sitemap.xml + llms.txt (${checkedImgs} <img> tags verified)`
  );
}

main();
