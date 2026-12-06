#!/usr/bin/env node
/**
 * Local Production Preview + Live /api/inquiry Server (Zero External Dependencies)
 * - Serves dist/ cleanly on 0.0.0.0:8088 (accessible on Mac localhost:8088 & LAN phone)
 * - Executes the exact same functions/api/inquiry.js handler for POST /api/inquiry
 *   and also logs every local test inquiry to data/inquiries-local.jsonl!
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { onRequestPost } from '../functions/api/inquiry.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const DATA_PATH = path.join(ROOT, 'data', 'site-data.json');
const LOCAL_LOG = path.join(ROOT, 'data', 'inquiries-local.jsonl');
const PORT = Number(process.env.PORT || 8088);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function loadDotEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const raw of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[k]) process.env[k] = v;
  }
}

function getRuntimeEnv() {
  const env = { ...process.env };
  try {
    const siteData = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
    const cfgEmail = siteData.config?.inquiry_email?.en || '';
    const cfgWa = siteData.config?.whatsapp_number?.en || '';
    if (!env.INQUIRY_TO_EMAIL && cfgEmail.includes('@')) env.INQUIRY_TO_EMAIL = cfgEmail;
    if (!env.WHATSAPP_FALLBACK_NUMBER && cfgWa) env.WHATSAPP_FALLBACK_NUMBER = cfgWa;
  } catch {}
  return env;
}

loadDotEnv();

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://localhost:${PORT}`);
  const reqPath = decodeURIComponent(urlObj.pathname);

  // Handle POST /api/inquiry via the exact Cloudflare Pages Function code
  if (req.method === 'POST' && reqPath === '/api/inquiry') {
    let rawBody = '';
    for await (const chunk of req) rawBody += chunk;
    try {
      const fakeReq = new Request(`http://localhost:${PORT}/api/inquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: rawBody
      });
      const response = await onRequestPost({ request: fakeReq, env: getRuntimeEnv() });
      const text = await response.text();
      // Also record locally for easy verification
      try {
        const entry = { ts: new Date().toISOString(), request: JSON.parse(rawBody), response: JSON.parse(text) };
        fs.appendFileSync(LOCAL_LOG, JSON.stringify(entry) + '\n', 'utf8');
      } catch {}
      res.writeHead(response.status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(text);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  // Static file serving from dist/
  let rel = reqPath.replace(/^\/+/, '');
  let target = path.join(DIST, rel);
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    target = path.join(target, 'index.html');
  } else if (!fs.existsSync(target) && fs.existsSync(target + '/index.html')) {
    target = target + '/index.html';
  }

  // Prevent directory traversal
  if (!path.resolve(target).startsWith(DIST) || !fs.existsSync(target)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
    return;
  }

  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(target).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[server] Haining Qisheng Production Preview listening on http://0.0.0.0:${PORT}/`);
  console.log(`[server] Serving dist/ + live POST /api/inquiry endpoint`);
});
