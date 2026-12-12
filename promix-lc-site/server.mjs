/**
 * Promix LC website server — zero-framework Node (>= 20).
 *
 *   GET  /*            static site from ./public (security headers, no directory listing)
 *   POST /api/order    order / quotation request: fields + BOM JSON + CAD files (multipart)
 *   GET  /api/health   liveness
 *
 * Every submitted order is validated, its DXF files are re-analysed and re-priced
 * on the server (the browser estimate is never trusted), then stored under
 * DATA_DIR and (optionally) e-mailed to staff + acknowledged to the customer.
 */
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validateFields, validateFiles, validateBom } from './lib/validate.mjs';
import { saveOrder } from './lib/store.mjs';
import { sendOrderEmails } from './lib/mailer.mjs';
import { priceOrder } from './public/assets/js/pricing.js';
import { analyzeDxf } from './public/assets/js/geometry.js';
import { SITE } from './public/assets/js/site-config.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
  '.webmanifest': 'application/manifest+json', '.dxf': 'application/dxf', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; media-src 'self'; style-src 'self'; script-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
};

// While the site is a preview (demo tariffs, specs "to confirm"), keep it out of search engines.
const ROBOTS_HEADERS = SITE.draftMode ? { 'X-Robots-Tag': 'noindex, nofollow' } : {};

/**
 * One `bytes=` range → [start, end] (inclusive), null when absent or not a single
 * byte range (then the whole file is sent), 'invalid' when it can't be satisfied.
 */
export function parseRange(header, size) {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header).trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  let start; let end;
  if (m[1] === '') { // suffix: the last N bytes
    const n = Number(m[2]);
    if (n === 0) return 'invalid';
    start = Math.max(0, size - n); end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start >= size || start > end) return 'invalid';
  return [start, end];
}

export function createSiteServer(opts = {}) {
  const env = { ...process.env, ...(opts.env || {}) };
  const dataDir = path.resolve(opts.dataDir || env.DATA_DIR || path.join(ROOT, 'data'));
  const maxFileBytes = Number(env.MAX_FILE_MB || 25) * 1024 * 1024;
  const maxFiles = Number(env.MAX_FILES || 20);
  const maxBodyBytes = maxFiles * maxFileBytes + 2 * 1024 * 1024;
  const rateMax = Number(env.RATE_LIMIT_ORDERS || 6);
  const rateWindowMs = Number(env.RATE_LIMIT_WINDOW_MIN || 10) * 60 * 1000;
  const trustProxy = env.TRUST_PROXY === '1';
  const sendMail = opts.sendMail || ((record, files) => sendOrderEmails(env, record, files));
  const hits = new Map();

  // Behind Cloudflare (tunnel) the real client is CF-Connecting-IP. Otherwise use the
  // RIGHTMOST X-Forwarded-For entry: the one our own proxy appended. The leftmost
  // entries are whatever the client chose to send and can't be trusted.
  function clientIp(req) {
    if (trustProxy) {
      const cf = String(req.headers['cf-connecting-ip'] || '').trim();
      if (cf) return cf;
      const xf = String(req.headers['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean);
      if (xf.length) return xf[xf.length - 1];
    }
    return req.socket.remoteAddress || 'unknown';
  }

  function rateLimited(ip) {
    const now = Date.now();
    const arr = (hits.get(ip) || []).filter(t => now - t < rateWindowMs);
    if (arr.length >= rateMax) { hits.set(ip, arr); return true; }
    arr.push(now); hits.set(ip, arr);
    if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(t => now - t < rateWindowMs)) hits.delete(k);
    return false;
  }

  function send(res, status, body, headers = {}) {
    const isJson = typeof body !== 'string' && !Buffer.isBuffer(body);
    const payload = isJson ? JSON.stringify(body) : body;
    res.writeHead(status, {
      ...SECURITY_HEADERS,
      ...ROBOTS_HEADERS,
      'Content-Type': isJson ? 'application/json; charset=utf-8' : 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    });
    res.end(payload);
  }

  async function serveStatic(req, res, urlPath) {
    let rel;
    try { rel = decodeURIComponent(urlPath); } catch { return send(res, 400, 'Bad request'); }
    if (rel.includes('\0')) return send(res, 400, 'Bad request');
    if (rel.endsWith('/')) rel += 'index.html';
    const abs = path.normalize(path.join(PUBLIC, rel));
    if (!abs.startsWith(PUBLIC + path.sep)) return send(res, 403, 'Forbidden');
    let st;
    try { st = await fsp.stat(abs); } catch { return notFound(res); }
    if (st.isDirectory()) return serveStatic(req, res, rel.replace(/\/?$/, '/'));
    const ext = path.extname(abs).toLowerCase();
    const type = MIME[ext];
    if (!type) return notFound(res);
    const isHtml = ext === '.html';
    const isMedia = rel.startsWith('/assets/media/');
    const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
    const headers = {
      ...SECURITY_HEADERS,
      ...ROBOTS_HEADERS,
      'Content-Type': type,
      'Content-Length': st.size,
      'Accept-Ranges': 'bytes',
      'Cache-Control': isHtml ? 'no-cache'
        : ext === '.woff2' ? 'public, max-age=31536000, immutable'
        : isMedia ? 'public, max-age=86400' : 'public, max-age=3600',
      ETag: etag,
    };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); return res.end(); }

    // Byte ranges: Safari/iOS only plays <video> from servers that answer them.
    const range = parseRange(req.headers.range, st.size);
    if (range === 'invalid') {
      res.writeHead(416, { ...SECURITY_HEADERS, 'Content-Range': `bytes */${st.size}` });
      return res.end();
    }
    if (range) {
      const [start, end] = range;
      res.writeHead(206, { ...headers, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${st.size}` });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(abs, { start, end }).pipe(res);
    }
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(abs).pipe(res);
  }

  async function notFound(res) {
    try {
      const html = await fsp.readFile(path.join(PUBLIC, '404.html'));
      send(res, 404, html, { 'Cache-Control': 'no-cache' });
    } catch { send(res, 404, 'Not found'); }
  }

  function limitStream(max) {
    let seen = 0;
    return new Transform({
      transform(chunk, _enc, cb) {
        seen += chunk.length;
        if (seen > max) return cb(Object.assign(new Error('too_large'), { code: 'too_large' }));
        cb(null, chunk);
      },
    });
  }

  async function handleOrder(req, res) {
    const wantsJson = String(req.headers.accept || '').includes('application/json');
    const reply = (status, body) => {
      if (wantsJson) return send(res, status, body);
      const ok = body.ok;
      const msg = ok
        ? `<h1>Cerere primită / Request received</h1><p>Număr / Number: <strong>${body.requestNumber}</strong></p>`
        : `<h1>Cererea nu a putut fi trimisă / Request could not be sent</h1><p>${body.error || 'invalid'}</p>`;
      return send(res, status, `<!doctype html><meta charset="utf-8"><title>Promix LC</title><link rel="stylesheet" href="/assets/css/site.css"><main class="plain-page">${msg}<p><a href="/">← Promix LC</a></p></main>`);
    };

    const ctype = String(req.headers['content-type'] || '');
    if (!ctype.startsWith('multipart/form-data')) return reply(415, { ok: false, error: 'content_type' });
    const len = Number(req.headers['content-length'] || 0);
    if (len > maxBodyBytes) return reply(413, { ok: false, error: 'too_large' });
    if (rateLimited(clientIp(req))) return reply(429, { ok: false, error: 'rate_limited' });

    let fd;
    try {
      const body = Readable.toWeb(req.pipe(limitStream(maxBodyBytes)));
      fd = await new Request('http://local/api/order', { method: 'POST', headers: { 'content-type': ctype }, body, duplex: 'half' }).formData();
    } catch (e) {
      return reply(e.code === 'too_large' ? 413 : 400, { ok: false, error: e.code === 'too_large' ? 'too_large' : 'bad_form' });
    }

    // Honeypot: bots fill the hidden "website" field. Pretend success, store nothing.
    if (String(fd.get('website') || '').trim()) return reply(200, { ok: true, requestNumber: 'PLC-000000-RCVD' });

    const { data: customer, errors } = validateFields(fd);
    const uploads = [...fd.getAll('files'), ...fd.getAll('files[]')];
    const { files, errors: fileErrors } = await validateFiles(uploads, { maxFiles, maxFileBytes });
    const { lines: bom, errors: bomErrors } = validateBom(fd.get('bom'), files.map(f => f.original));
    if (files.length === 0 && bom.length === 0 && !customer.project) errors.files = 'required';
    if (Object.keys(errors).length || fileErrors.length || bomErrors.length) {
      return reply(400, { ok: false, error: 'validation', fields: errors, files: fileErrors, bom: bomErrors });
    }

    // Server-side estimate: re-analyse each DXF, re-price the whole BOM.
    const analyses = {};
    const pricingLines = bom.map(l => {
      const f = l.file ? files.find(x => x.original === l.file) : null;
      if (!f || f.ext !== '.dxf') return { ...l, manual: true };
      try {
        const a = analyzeDxf(f.buffer.toString('latin1'), { unitOverride: l.units || undefined });
        analyses[l.id] = {
          units: a.units, cutLengthMm: a.cutLengthMm, pierces: a.pierces, bbox: a.bbox, netAreaMm2: a.netAreaMm2,
          partCount: a.partCount, holeCount: a.holeCount, openCount: a.openCount, warnings: a.warnings,
        };
        return { ...l, geometry: { cutLengthMm: a.cutLengthMm, pierces: a.pierces, bboxW: a.bbox.width, bboxH: a.bbox.height, netAreaMm2: a.netAreaMm2 } };
      } catch (e) {
        analyses[l.id] = { error: String(e.message || e) };
        return { ...l, manual: true };
      }
    });
    const options = { supply: customer.supply, deburring: customer.deburring, urgent: customer.urgent };
    const estimate = priceOrder({ lines: pricingLines, ...options });

    let clientEstimate = null;
    try { clientEstimate = JSON.parse(String(fd.get('client_estimate') || 'null')); } catch { /* ignore */ }

    const { supply, deburring, urgent, lang, consent, ...customerOnly } = customer;
    const record = {
      lang,
      consentAt: consent ? new Date().toISOString() : null,
      customer: customerOnly,
      options,
      bom,
      analyses,
      estimate,
      clientEstimateNet: typeof clientEstimate?.net === 'number' ? clientEstimate.net : null,
      userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
    };
    let saved;
    try {
      saved = await saveOrder(dataDir, record, files);
    } catch (e) {
      console.error('[order] save failed:', e);
      return reply(500, { ok: false, error: 'storage' });
    }
    console.log(`[order] ${saved.number} — ${customer.company} — ${files.length} file(s), ${bom.length} line(s), est. ${estimate.totals.net} RON net (${estimate.status})`);

    const absFiles = saved.record.files.map((f, i) => ({ original: f.original, size: f.size, path: path.join(saved.dir, f.stored), i }));
    Promise.resolve(sendMail(saved.record, absFiles)).catch(e => console.error('[mail] failed:', e));

    return reply(200, {
      ok: true,
      requestNumber: saved.number,
      estimate: { status: estimate.status, totals: estimate.totals, demoTariffs: estimate.demoTariffs },
    });
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/api/order') {
        if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'method' }, { Allow: 'POST' });
        return await handleOrder(req, res);
      }
      if (url.pathname === '/api/health') return send(res, 200, { ok: true });
      if (url.pathname.startsWith('/api/')) return send(res, 404, { ok: false, error: 'not_found' });
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
      return await serveStatic(req, res, url.pathname);
    } catch (e) {
      console.error('[server] unhandled:', e);
      if (!res.headersSent) send(res, 500, { ok: false, error: 'server' });
      else res.destroy();
    }
  });
  server.requestTimeout = 5 * 60 * 1000;
  return server;
}

// Run directly: `node server.mjs`
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const port = Number(process.env.PORT || 8080);
  const host = process.env.HOST || '0.0.0.0';
  createSiteServer().listen(port, host, () => {
    console.log(`Promix LC site → http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`);
    if (!process.env.SMTP_HOST) console.log('  (SMTP not configured: orders are stored in DATA_DIR but no e-mails are sent)');
  });
}
