import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { EN } from '../public/assets/js/i18n.js';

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
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/);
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
