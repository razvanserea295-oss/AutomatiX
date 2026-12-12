import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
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
    ...[...html.matchAll(/(?:href|src)="\/(assets\/[^"#?]+)"/g)].map(m => m[1]),
    ...[...css.matchAll(/url\(\.\.\/([^)]+)\)/g)].map(m => `assets/${m[1]}`),
  ]);
  assert.ok(refs.size > 10);
  for (const r of refs) await access(new URL(r, root)).catch(() => assert.fail(`missing asset: ${r}`));
});
