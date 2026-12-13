/**
 * HTTP-level tests for server.mjs: static serving + security headers,
 * path traversal, and POST /api/order (validation, file signatures,
 * honeypot, server-side re-pricing, storage permissions, rate limit).
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSiteServer, parseRange } from '../server.mjs';
import { bendsText } from '../lib/mailer.mjs';
import { SITE } from '../public/assets/js/site-config.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FLANGE = await fs.readFile(path.join(HERE, '..', 'public', 'samples', 'flansa-DN100_10mm.dxf'));

let dataDir, server, base;
const mails = [];

async function start(env = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'plc-test-'));
  const srv = createSiteServer({ dataDir: dir, env, sendMail: (record, files) => { mails.push({ record, files }); } });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return { dir, srv, base: `http://127.0.0.1:${srv.address().port}` };
}

before(async () => ({ dir: dataDir, srv: server, base } = await start({ RATE_LIMIT_ORDERS: '100' })));
after(async () => {
  await new Promise(r => server.close(r));
  await fs.rm(dataDir, { recursive: true, force: true });
});

function validForm({ file = FLANGE, fileName = 'flansa-DN100_10mm.dxf', extra = {} } = {}) {
  const fd = new FormData();
  const fields = {
    company: 'Test SRL', contact: 'Ion Test', email: 'ion@example.com', phone: '+40 700 000 000',
    country: 'România', consent: '1', supply: 'client', lang: 'ro', ...extra,
  };
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  fd.append('files', new Blob([file]), fileName);
  fd.set('bom', JSON.stringify([{ id: 'L1', name: 'Flanșă', file: fileName, material: 'carbon_steel', thickness: 10, qty: 4 }]));
  return fd;
}

const post = (fd, headers = {}) => fetch(`${base}/api/order`, { method: 'POST', body: fd, headers: { Accept: 'application/json', ...headers } });

/** Raw request so the path reaches the server without client-side URL normalisation. */
function rawGet(p) {
  const { port } = server.address();
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: p }, res => { res.resume(); resolve(res.statusCode); }).on('error', reject);
  });
}

async function listOrders(dir = dataDir) {
  try { return await fs.readdir(path.join(dir, 'orders')); } catch { return []; }
}

test('serves the home page with security headers', async () => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/html/);
  assert.match(r.headers.get('content-security-policy'), /script-src 'self'/);
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
  assert.match(await r.text(), /Promix LC/);
});

test('health endpoint', async () => {
  const r = await fetch(`${base}/api/health`);
  assert.deepEqual(await r.json(), { ok: true });
});

test('blocks path traversal and never serves server files or data', async () => {
  for (const p of ['/..%2fserver.mjs', '/%2e%2e/server.mjs', '/..%2f..%2fetc%2fpasswd', '/assets/..%2f..%2fpackage.json']) {
    const status = await rawGet(p);
    assert.ok(status === 403 || status === 404, `${p} → ${status}`);
  }
  assert.equal((await fetch(`${base}/data/`)).status, 404);
  assert.equal((await fetch(`${base}/server.mjs`)).status, 404);
});

test('unknown extensions are not served', async () => {
  assert.equal((await fetch(`${base}/assets/js/pricing.js.bak`)).status, 404);
});

test('videos are served as video/mp4 with byte ranges (needed by Safari/iOS)', async () => {
  const url = `${base}/assets/media/hero-loop.mp4`;
  const full = await fetch(url);
  assert.equal(full.status, 200);
  assert.equal(full.headers.get('content-type'), 'video/mp4');
  assert.equal(full.headers.get('accept-ranges'), 'bytes');
  const size = Number(full.headers.get('content-length'));
  const whole = Buffer.from(await full.arrayBuffer());
  assert.equal(whole.length, size);

  const part = await fetch(url, { headers: { Range: 'bytes=0-1' } });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get('content-range'), `bytes 0-1/${size}`);
  assert.deepEqual(Buffer.from(await part.arrayBuffer()), whole.subarray(0, 2));

  const tail = await fetch(url, { headers: { Range: 'bytes=-10' } });
  assert.equal(tail.status, 206);
  assert.deepEqual(Buffer.from(await tail.arrayBuffer()), whole.subarray(size - 10));

  const bad = await fetch(url, { headers: { Range: `bytes=${size}-` } });
  assert.equal(bad.status, 416);
  assert.equal(bad.headers.get('content-range'), `bytes */${size}`);
  await bad.arrayBuffer();
});

test('parseRange', () => {
  assert.equal(parseRange(undefined, 100), null);
  assert.deepEqual(parseRange('bytes=10-19', 100), [10, 19]);
  assert.deepEqual(parseRange('bytes=90-', 100), [90, 99]);
  assert.deepEqual(parseRange('bytes=90-500', 100), [90, 99]);
  assert.deepEqual(parseRange('bytes=-5', 100), [95, 99]);
  assert.deepEqual(parseRange('bytes=-500', 100), [0, 99]);
  assert.equal(parseRange('bytes=0-1,5-6', 100), null); // multi-range: whole file
  assert.equal(parseRange('items=0-1', 100), null);
  assert.equal(parseRange('bytes=100-', 100), 'invalid');
  assert.equal(parseRange('bytes=20-10', 100), 'invalid');
  assert.equal(parseRange('bytes=-0', 100), 'invalid');
});

test('GET /api/order is 405, non-multipart POST is 415', async () => {
  assert.equal((await fetch(`${base}/api/order`)).status, 405);
  const r = await fetch(`${base}/api/order`, { method: 'POST', body: '{}', headers: { 'content-type': 'application/json', Accept: 'application/json' } });
  assert.equal(r.status, 415);
});

test('valid order is stored, re-priced on the server and mailed', async () => {
  const before = (await listOrders()).length;
  mails.length = 0;
  const fd = validForm();
  fd.set('client_estimate', JSON.stringify({ net: 1 })); // a tampered client total must not matter
  const r = await post(fd);
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.equal(body.ok, true);
  assert.match(body.requestNumber, /^PLC-\d{6}-[A-HJ-NP-Z2-9]{5}$/);
  assert.equal(body.estimate.status, 'complete');
  assert.ok(body.estimate.totals.net > 1);
  assert.equal(body.estimate.demoTariffs, true);

  const orders = await listOrders();
  assert.equal(orders.length, before + 1);
  const dir = path.join(dataDir, 'orders', body.requestNumber);
  const record = JSON.parse(await fs.readFile(path.join(dir, 'order.json'), 'utf8'));
  assert.equal(record.customer.company, 'Test SRL');
  assert.equal(record.clientEstimateNet, 1);
  assert.equal(record.estimate.totals.net, body.estimate.totals.net);
  assert.equal(record.analyses.L1.pierces, 10);
  assert.ok(Math.abs(record.analyses.L1.cutLengthMm - 1457.7) < 0.5);

  if (process.platform !== 'win32') {
    assert.equal((await fs.stat(dir)).mode & 0o777, 0o700);
    assert.equal((await fs.stat(path.join(dir, 'order.json'))).mode & 0o777, 0o600);
  }
  await new Promise(r => setImmediate(r));
  assert.equal(mails.length, 1);
  assert.equal(mails[0].record.number, body.requestNumber);
});

test('missing required fields → 400 with field errors, nothing stored', async () => {
  const before = (await listOrders()).length;
  const fd = validForm({ extra: { company: '', email: 'not-an-email', consent: '0' } });
  const r = await post(fd);
  assert.equal(r.status, 400);
  const body = await r.json();
  assert.equal(body.error, 'validation');
  assert.equal(body.fields.company, 'required');
  assert.equal(body.fields.email, 'invalid');
  assert.equal(body.fields.consent, 'required');
  assert.equal((await listOrders()).length, before);
});

test('renamed executable and wrong extension are rejected', async () => {
  const exe = Buffer.concat([Buffer.from('MZ'), Buffer.alloc(200, 0)]);
  let r = await post(validForm({ file: exe, fileName: 'piesa.dxf' }));
  assert.equal(r.status, 400);
  let body = await r.json();
  assert.deepEqual(body.files, [{ name: 'piesa.dxf', code: 'executable' }]);

  r = await post(validForm({ file: Buffer.from('#!/bin/sh\necho hi\n'), fileName: 'desen.pdf' }));
  body = await r.json();
  assert.equal(body.files[0].code, 'executable');

  r = await post(validForm({ file: Buffer.from('hello'), fileName: 'run.exe' }));
  body = await r.json();
  assert.equal(body.files[0].code, 'extension');

  r = await post(validForm({ file: Buffer.from('not a pdf'), fileName: 'desen.pdf' }));
  body = await r.json();
  assert.equal(body.files[0].code, 'signature');
});

test('press brake bending is stored on the BOM line and does not change the automatic price', async () => {
  const plain = await (await post(validForm())).json();
  const fd = validForm();
  fd.set('bom', JSON.stringify([{ id: 'L1', name: 'Consolă', file: 'flansa-DN100_10mm.dxf', material: 'carbon_steel', thickness: 10, qty: 4, bending: true, bends: 3 }]));
  const r = await post(fd);
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.equal(body.estimate.totals.net, plain.estimate.totals.net);
  const record = JSON.parse(await fs.readFile(path.join(dataDir, 'orders', body.requestNumber, 'order.json'), 'utf8'));
  assert.equal(record.bom[0].bending, true);
  assert.equal(record.bom[0].bends, 3);
  assert.equal(JSON.parse(await fs.readFile(path.join(dataDir, 'orders', plain.requestNumber, 'order.json'), 'utf8')).bom[0].bending, false);
});

test('invalid number of bends is rejected; bends without bending are ignored', async () => {
  for (const bends of [0, 51, 2.5, 'x', true, [3], '0x10', ' 3', '3.0']) {
    const fd = validForm();
    fd.set('bom', JSON.stringify([{ id: 'L1', file: 'flansa-DN100_10mm.dxf', material: 'carbon_steel', thickness: 10, qty: 1, bending: true, bends }]));
    const r = await post(fd);
    assert.equal(r.status, 400, `bends=${bends}`);
    assert.deepEqual((await r.json()).bom, ['line_0_bends']);
  }
  const fd = validForm();
  fd.set('bom', JSON.stringify([{ id: 'L1', file: 'flansa-DN100_10mm.dxf', material: 'carbon_steel', thickness: 10, qty: 1, bending: 'yes', bends: 99 }]));
  const r = await post(fd);
  assert.equal(r.status, 200);
  const record = JSON.parse(await fs.readFile(path.join(dataDir, 'orders', (await r.json()).requestNumber, 'order.json'), 'utf8'));
  assert.equal(record.bom[0].bending, false);
  assert.equal(record.bom[0].bends, null);
});

test('bends text: singular, plural and the Romanian "de" from 20', () => {
  assert.equal(bendsText(1, 'ro'), '1 îndoire/buc');
  assert.equal(bendsText(3, 'ro'), '3 îndoiri/buc');
  assert.equal(bendsText(20, 'ro'), '20 de îndoiri/buc');
  assert.equal(bendsText(1, 'en'), '1 bend/pc');
  assert.equal(bendsText(4, 'en'), '4 bends/pc');
});

test('files sent as files[] (the name PHP hosting needs) are accepted', async () => {
  const fd = validForm();
  const blob = fd.get('files');
  fd.delete('files');
  fd.append('files[]', blob, 'flansa-DN100_10mm.dxf');
  const r = await post(fd);
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.equal(body.estimate.status, 'complete');
});

test('BOM line pointing at a file that was not uploaded is rejected', async () => {
  const fd = validForm();
  fd.set('bom', JSON.stringify([{ id: 'L1', file: 'altceva.dxf', material: 'carbon_steel', thickness: 10, qty: 1 }]));
  const r = await post(fd);
  assert.equal(r.status, 400);
  assert.deepEqual((await r.json()).bom, ['line_0_file']);
});

test('honeypot submissions get a fake receipt and are not stored', async () => {
  const before = (await listOrders()).length;
  const r = await post(validForm({ extra: { website: 'http://spam.example' } }));
  assert.equal(r.status, 200);
  assert.equal((await r.json()).requestNumber, 'PLC-000000-RCVD');
  assert.equal((await listOrders()).length, before);
});

test('non-JSON clients get an HTML confirmation page', async () => {
  const r = await fetch(`${base}/api/order`, { method: 'POST', body: validForm(), headers: { Accept: 'text/html' } });
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/html/);
  assert.match(await r.text(), /PLC-\d{6}-/);
});

test('rate limit per IP', async () => {
  const s = await start({ RATE_LIMIT_ORDERS: '2' });
  try {
    const statuses = [];
    for (let i = 0; i < 3; i++) {
      const r = await fetch(`${s.base}/api/order`, { method: 'POST', body: validForm({ extra: { website: 'x' } }), headers: { Accept: 'application/json' } });
      statuses.push(r.status);
      await r.arrayBuffer();
    }
    assert.deepEqual(statuses, [200, 200, 429]);
  } finally {
    await new Promise(r => s.srv.close(r));
    await fs.rm(s.dir, { recursive: true, force: true });
  }
});

test('draft mode keeps the site out of search engines', async () => {
  const r = await fetch(`${base}/`);
  if (SITE.draftMode) assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  else assert.equal(r.headers.get('x-robots-tag'), null);
});

test('behind a proxy the rate limit keys on the real client IP, not a forged X-Forwarded-For', async () => {
  const s = await start({ RATE_LIMIT_ORDERS: '2', TRUST_PROXY: '1' });
  const send = (headers) => fetch(`${s.base}/api/order`, {
    method: 'POST', body: validForm({ extra: { website: 'x' } }), headers: { Accept: 'application/json', ...headers },
  }).then(async r => { await r.arrayBuffer(); return r.status; });
  try {
    // Cloudflare: same CF-Connecting-IP, client rotates a forged XFF → still limited.
    const cf = [];
    for (let i = 0; i < 3; i++) cf.push(await send({ 'cf-connecting-ip': '203.0.113.7', 'x-forwarded-for': `10.0.0.${i}, 203.0.113.7` }));
    assert.deepEqual(cf, [200, 200, 429]);
    // Generic proxy: the rightmost XFF entry (appended by our proxy) is the key.
    const xf = [];
    for (let i = 0; i < 3; i++) xf.push(await send({ 'x-forwarded-for': `198.51.100.${i}, 192.0.2.44` }));
    assert.deepEqual(xf, [200, 200, 429]);
    // A different real client is not affected.
    assert.equal(await send({ 'cf-connecting-ip': '203.0.113.99' }), 200);
  } finally {
    await new Promise(r => s.srv.close(r));
    await fs.rm(s.dir, { recursive: true, force: true });
  }
});
