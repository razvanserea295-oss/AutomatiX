// The Romanian service and guide pages (public/<slug>/index.html), built by tools/pages/build-pages.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { PAGES, SITE_URL, renderAll, telHref } from '../tools/pages/build-pages.mjs';
import { SITE } from '../public/assets/js/site-config.js';
import { CUT_PARAMS } from '../public/assets/js/cut-params.js';
import { HUB, SERVICES } from '../tools/pages/content.mjs';

const pub = (p) => new URL(`../public/${p}`, import.meta.url);
const read = (p) => readFile(pub(p), 'utf8');
const exists = (p) => access(pub(p)).then(() => true, () => false);

const home = await read('index.html');
const pages = await Promise.all(PAGES.map(async p => ({ ...p, path: `/${p.slug}/`, html: await read(`${p.slug}/index.html`) })));
const all = [{ slug: '', path: '/', html: home }, ...pages];
const strip = (html) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('the committed pages and sitemap match the generator (run tools/pages/build-pages.mjs)', async () => {
  for (const [rel, content] of renderAll()) assert.equal(await read(rel), content, `public/${rel} is out of date`);
});

test('the sitemap lists the home page and every service page, nothing else', async () => {
  const locs = [...(await read('sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(locs, all.map(p => `${SITE_URL}${p.slug ? `${p.slug}/` : ''}`));
});

test('each page has its own title, description, h1 and a canonical address pointing at itself', () => {
  const seen = { title: new Set(), description: new Set(), h1: new Set() };
  for (const p of all) {
    const title = p.html.match(/<title>([^<]+)<\/title>/)?.[1];
    const desc = p.html.match(/<meta name="description" content="([^"]+)">/)?.[1];
    const h1s = [...p.html.matchAll(/<h1[\s>][\s\S]*?<\/h1>/g)];
    assert.ok(title && title.length <= 70, `${p.path}: title "${title}" (${title?.length})`);
    assert.ok(desc && desc.length >= 70 && desc.length <= 160, `${p.path}: description is ${desc?.length} characters`);
    assert.equal(h1s.length, 1, `${p.path}: one h1`);
    assert.match(p.html, new RegExp(`<link rel="canonical" href="${SITE_URL}${p.slug ? `${p.slug}/` : ''}">`), p.path);
    assert.doesNotMatch(p.html, /noindex/, p.path);
    assert.match(p.html, /<html lang="ro">/, p.path);
    for (const [k, v] of [['title', title], ['description', desc], ['h1', strip(h1s[0][0]).trim()]]) {
      assert.ok(!seen[k].has(v), `${p.path}: duplicate ${k} "${v}"`);
      seen[k].add(v);
    }
  }
});

test('no inline styles or scripts on the pages (the CSP forbids them); structured data parses', () => {
  for (const p of pages) {
    assert.doesNotMatch(p.html, /\sstyle="/, p.path);
    assert.doesNotMatch(p.html, /<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>/, p.path);
    assert.doesNotMatch(p.html, /\son[a-z]+="/, p.path);
    const blocks = [...p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    assert.equal(blocks.length, 1, p.path);
    const graph = blocks[0]['@graph'];
    const crumbs = graph.find(n => n['@type'] === 'BreadcrumbList');
    const up = { part: [SERVICES, HUB], service: [SERVICES] }[p.group] ?? [];
    const trail = [SITE_URL, ...up.map(s => `${SITE_URL}${s}/`), `${SITE_URL}${p.slug}/`];
    assert.deepEqual(crumbs.itemListElement.map(i => i.item), trail, p.path);
    assert.equal((p.html.match(/<nav class="crumbs"[\s\S]*?<\/nav>/)[0].match(/<li/g) || []).length, trail.length, `${p.path}: visible breadcrumb`);
    assert.equal(graph.some(n => n['@type'] === 'Service'), !!p.service, p.path);
    // ids in the page are unique
    const ids = [...p.html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], p.path);
  }
});

test('every internal link and asset on every page exists, anchors included', async () => {
  const idsOf = new Map(all.map(p => [p.path, new Set([...p.html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))]));
  for (const p of all) {
    const refs = [
      ...[...p.html.matchAll(/(?:href|src|poster)="(\/[^"]*)"/g)].map(m => m[1]),
      ...[...p.html.matchAll(/srcset="([^"]+)"/g)].flatMap(m => m[1].split(',').map(c => c.trim().split(/\s+/)[0])),
    ];
    for (const ref of refs) {
      const [path, hash] = ref.split('#');
      if (path.startsWith('/api/')) continue;
      if (path.endsWith('/')) {
        assert.ok(idsOf.has(path), `${p.path} links to ${ref}, which is not a page`);
        if (hash) assert.ok(idsOf.get(path).has(hash), `${p.path} links to ${ref}: no element #${hash}`);
      } else {
        assert.ok(await exists(path.slice(1)), `${p.path} references missing ${ref}`);
      }
    }
    for (const m of p.html.matchAll(/href="#([^"]+)"/g)) assert.ok(idsOf.get(p.path).has(m[1]), `${p.path}: no element #${m[1]}`);
  }
});

test('the pages link to each other, and the home page links to all of them', () => {
  for (const p of pages) {
    assert.ok(home.includes(`href="${p.path}`), `the home page does not link to ${p.path}`);
    for (const q of pages) if (q !== p) assert.ok(p.html.includes(`href="${q.path}"`), `${p.path} does not link to ${q.path}`);
  }
});

test('the pages use the configured phone number and the process-chart thicknesses', () => {
  const c = SITE.company;
  for (const p of pages) {
    if (c.phone) {
      assert.ok(p.html.includes(`href="${telHref(c.phone)}"`), `${p.path}: phone link`);
      assert.ok(p.html.includes(c.phone), `${p.path}: phone number`);
    }
  }
  const tableOf = (slug) => pages.find(p => p.slug === slug).html;
  for (const [slug, mat] of [['debitare-laser-otel', 'carbon_steel'], ['debitare-laser-inox', 'stainless_steel']]) {
    assert.ok(tableOf(slug).includes(`<td>${CUT_PARAMS[mat].map(r => r.thickness).join(', ')} mm</td>`), slug);
  }
});

test('the pages state nothing that is not verified yet', () => {
  for (const p of pages) {
    const text = strip(p.html);
    // machine specs still waiting for the nameplate / documentation
    for (const [key, spec] of Object.entries(SITE.machine)) {
      if (!spec.verified && typeof spec.value === 'string') assert.ok(!text.includes(spec.value), `${p.path}: unverified ${key}`);
    }
    assert.doesNotMatch(text, /\bkW\b|6000|2500 mm/, p.path);
    // materials not offered yet
    for (const [mat, cfg] of Object.entries(SITE.materials)) {
      if (mat === 'aluminium' && !cfg.validated) assert.doesNotMatch(text, /alumin/i, p.path);
    }
    // no invented figures: tolerances, lead times, prices, certifications, reviews
    assert.doesNotMatch(text, /±|\b\d+\s*(zile|ore)\b|\b\d+([.,]\d+)?\s*(lei|ron|eur|€)\b|ISO\s?9001|certificat|recenzi|\bstele\b/i, p.path);
    // contact details only from site-config (no address while none is configured)
    if (!SITE.company.address) assert.doesNotMatch(p.html, /#i-pin"/, p.path);
    if (!SITE.company.email) assert.doesNotMatch(p.html, /mailto:/, p.path);
  }
});

test('every page has a real article, not a thin page (at least 400 words; 250 for the contact page)', () => {
  for (const p of pages) {
    const article = p.html.match(/<article class="prose">([\s\S]*?)<\/article>/)[1];
    const words = strip(article).trim().split(' ').length;
    assert.ok(words >= (p.slug === 'contact' ? 250 : 400), `${p.path}: ${words} words`);
  }
});

test('each kind of part on the home page opens its own page', () => {
  const figs = [...home.matchAll(/<figure class="part[^"]*">[\s\S]*?<\/figure>/g)].map(m => m[0]);
  const parts = pages.filter(p => p.group === 'part').map(p => p.path);
  assert.equal(figs.length, parts.length);
  assert.deepEqual(figs.map(f => f.match(/href="([^"]+)"/)?.[1]).sort(), [...parts].sort());
});

test('pages morph into each other, except for visitors who ask for reduced motion', async () => {
  const css = await read('assets/css/site.css');
  assert.match(css, /@view-transition \{ navigation: auto; \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ @view-transition \{ navigation: none; \} \}/);
  for (const p of all) {
    // a classic script in <head>, so its pagereveal listener runs before the first frame
    const head = p.html.split('</head>')[0];
    assert.match(head, /<script src="\/assets\/js\/vt\.js"><\/script>/, p.path);
    assert.ok(head.indexOf('vt.js') < head.indexOf('type="module"'), `${p.path}: vt.js before the module`);
  }
  // part pages carry the same drawing as their figure on the home page, so one can morph into the other
  for (const p of pages.filter(q => q.group === 'part')) assert.match(p.html, /<div class="hero-art" aria-hidden="true"><svg class="art-part"/, p.path);
});

test('every page has the same main menu, and it marks where you are', () => {
  const main = pages.filter(p => p.group === 'main');
  assert.deepEqual(main.map(p => p.nav), ['Mașina', 'Servicii', 'Materiale', 'Proces', 'Contact']);
  const hrefs = ['/', ...main.map(p => p.path)];
  for (const p of all) {
    const nav = p.html.match(/<nav class="nav" id="nav"[\s\S]*?<\/nav>/)[0];
    const links = [...nav.matchAll(/<a href="([^"]+)"/g)].map(m => (m[1] === '#top' ? '/' : m[1]));
    assert.deepEqual(links, hrefs, `${p.path}: menu`);
    const current = [...nav.matchAll(/<a href="([^"]+)" aria-current="(page|true)">/g)].map(m => [m[1], m[2]]);
    const expected = p.group === 'main' ? [[p.path, 'page']]
      : ['service', 'part'].includes(p.group) ? [[`/${SERVICES}/`, 'true']]
      : p.group === 'guide' ? [] : [['#top', 'page']];
    assert.deepEqual(current, expected, `${p.path}: current menu entry`);
    assert.equal((nav.match(/class="nav-ind"/g) || []).length, expected.length, `${p.path}: one sliding underline`);
  }
});

test('the main pages show the data, not a copy of it', () => {
  const html = (slug) => pages.find(p => p.slug === slug).html;
  // machine: every verified spec and nothing else
  const specs = html('masina-debitare-laser').match(/<dl class="spec-list">([\s\S]*?)<\/dl>/)[1];
  const shown = Object.values(SITE.machine).filter(s => s.verified).map(s => (typeof s.value === 'object' ? s.value.ro : s.value));
  assert.equal((specs.match(/<dd>/g) || []).length, shown.length);
  for (const v of shown) assert.ok(specs.includes(`<dd>${v}</dd>`), v);
  // materials: the thickness lists of the process charts
  const mat = html('materiale-grosimi-tabla');
  for (const m of ['carbon_steel', 'stainless_steel']) assert.ok(mat.includes(`<td class="thk-list">${CUT_PARAMS[m].map(r => r.thickness).join(' · ')}</td>`), m);
  // services: one card per service and part page, each linking its page
  const hub = html(SERVICES);
  for (const p of pages.filter(q => q.group === 'service' || q.group === 'part')) {
    assert.ok(hub.includes(`<a href="${p.path}" class="card-title-link">`), `${SERVICES}: card for ${p.path}`);
  }
  // contact: the configured phone, as a link
  if (SITE.company.phone) assert.ok(html('contact').includes(`<a href="${telHref(SITE.company.phone)}">${SITE.company.phone}</a>`));
});
