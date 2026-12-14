import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { EN } from '../public/assets/js/i18n.js';
import { SITE } from '../public/assets/js/site-config.js';

const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../public/assets/css/site.css', import.meta.url), 'utf8');

test('every translatable text on the page has an English version', () => {
  const keys = new Set([...html.matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]));
  for (const m of html.matchAll(/data-i18n-attr="([^"]+)"/g)) for (const pair of m[1].split(';')) keys.add(pair.split(':')[1]);
  assert.ok(keys.size > 100);
  assert.deepEqual([...keys].filter(k => EN[k] === undefined), []);
});

test('element ids are unique (the scripts look them up by id)', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test('no inline styles or scripts (the CSP forbids them)', () => {
  assert.doesNotMatch(html, /\sstyle="/);
  // JSON-LD is data, never executed, so the CSP does not apply to it.
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>/);
});

test('every asset the page and the stylesheet reference exists', async () => {
  const root = new URL('../public/', import.meta.url);
  const refs = new Set([
    ...[...html.matchAll(/(?:href|src|poster)="\/(assets\/[^"#?]+)"/g)].map(m => m[1]),
    ...[...html.matchAll(/srcset="([^"]+)"/g)].flatMap(m => m[1].split(',').map(c => c.trim().split(/\s+/)[0].replace(/^\//, ''))),
    ...[...css.matchAll(/url\(\.\.\/([^)]+)\)/g)].map(m => `assets/${m[1]}`),
  ]);
  assert.ok(refs.size > 10);
  for (const r of refs) await access(new URL(r, root)).catch(() => assert.fail(`missing asset: ${r}`));
});

test('published photos and videos carry no camera metadata (GPS location, device)', async () => {
  const dir = new URL('../public/assets/media/', import.meta.url);
  const files = await readdir(dir);
  assert.ok(files.some(f => f.endsWith('.mp4')) && files.some(f => f.endsWith('.webp')));
  for (const f of files) {
    const bytes = await readFile(new URL(f, dir));
    const text = bytes.toString('latin1');
    // long markers only, so compressed data can't match them by chance
    for (const marker of ['com.apple.quicktime', 'Exif\0\0', 'EXIF', '\u00A9xyz', 'iPhone']) {
      assert.ok(!text.includes(marker), `${f} contains camera metadata (${JSON.stringify(marker)})`);
    }
  }
});

test('search engines may index the page, at one canonical address', async () => {
  const read = (p) => readFile(new URL(p, import.meta.url), 'utf8');
  const site = 'https://debitare-laser-neamt.ro/';
  assert.match(html, new RegExp(`<link rel="canonical" href="${site}">`));
  assert.doesNotMatch(html, /<meta name="robots"[^>]*noindex/);
  assert.match(html, /<title>[^<]*Debitare laser Neamț[^<]*<\/title>/);
  // Unverified machine specs are not even in the page source (app.js fills them in once verified).
  for (const [key, spec] of Object.entries(SITE.machine)) {
    if (!spec.verified && typeof spec.value === 'string') assert.ok(!html.includes(spec.value.split(' ')[0] + '<small>'), `${key} is in the HTML`);
  }
  assert.doesNotMatch(html, /\b12\s*(<small>)?\s*kW/i);
  const desc = html.match(/<meta name="description" content="([^"]+)">/)?.[1] ?? '';
  assert.ok(desc.length >= 70 && desc.length <= 160, `description is ${desc.length} characters`);

  const robots = await read('../public/robots.txt');
  assert.match(robots, new RegExp(`^Sitemap: ${site}sitemap\\.xml$`, 'm'));
  assert.doesNotMatch(robots, /^Disallow: \/$/m);
  const sitemap = await read('../public/sitemap.xml');
  assert.equal([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)][0]?.[1], site);   // the service pages follow (pages.test.mjs)

  // Structured data: valid JSON, the same phone as the contact section, a logo that exists.
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  assert.equal(blocks.length, 1);
  const org = blocks[0]['@graph'].find(n => n['@type'] === 'Organization');
  const digits = SITE.company.phone.replace(/[^0-9]/g, '');
  assert.equal(org.telephone, digits.startsWith('0') ? `+40${digits.slice(1)}` : `+${digits}`);
  assert.equal(org.url, site);
  assert.ok(org.logo.startsWith(site));
  await access(new URL(`../public/${org.logo.slice(site.length)}`, import.meta.url));

  // The PHP hosting must not send the old preview "noindex" header (the admin page sets its own).
  assert.doesNotMatch(await read('../hosting/infinityfree/.htaccess'), /^\s*Header[^\n]*X-Robots-Tag/m);
  // Crawlers browse in English: the starting language must not come from the browser.
  assert.doesNotMatch(await read('../public/assets/js/i18n.js'), /navigator\.language/);
});

test('the Google Search Console verification tag is in the page head, once', () => {
  const head = html.slice(0, html.indexOf('</head>'));
  assert.equal([...head.matchAll(/<meta name="google-site-verification" content="[\w-]+">/g)].length, 1);
  assert.equal([...html.matchAll(/google-site-verification/g)].length, 1);
});
