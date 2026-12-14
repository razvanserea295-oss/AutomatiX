#!/usr/bin/env node
/**
 * Builds the Romanian service pages (public/<slug>/index.html) and sitemap.xml
 * from tools/pages/content.mjs. Zero dependencies.
 *
 *   node tools/pages/build-pages.mjs          write the files
 *   node tools/pages/build-pages.mjs --check  exit 1 if a file is out of date
 *
 * The pages share the home page's stylesheet, header and footer. The phone
 * number, company details and contact links come from site-config.js, so run
 * this again after editing that file (the InfinityFree build does it for you).
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { SITE } from '../../public/assets/js/site-config.js';
import { CUT_PARAMS } from '../../public/assets/js/cut-params.js';
import { PAGES, SITE_URL, HUB, SERVICES } from './content.mjs';
import { artFor, cardIcon } from './art.mjs';

const PUBLIC = new URL('../../public/', import.meta.url);

export { PAGES, SITE_URL };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function telHref(phone) {
  const n = phone.replace(/[^+0-9]/g, '');
  if (n.startsWith('00')) return `tel:+${n.slice(2)}`;
  if (n.startsWith('0')) return `tel:+40${n.slice(1)}`;
  return `tel:${n}`;
}
const intlPhone = (phone) => telHref(phone).slice(4);

const SPRITE = {
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  pin: '<path d="M12 21s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  upload: '<path d="M12 15V4M7 9l5-5 5 5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
};
const icon = (name, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;


function phoneLine(c) {
  return c.phoneName ? `${c.phone} (${c.phoneName})` : c.phone;
}

function contactItems(c) {
  const items = [];
  const addr = [c.address, c.city, c.country].filter(Boolean).join(', ');
  if (c.address) items.push(['pin', 'Adresă', addr, c.mapsUrl || null]);
  if (c.phone) items.push(['phone', 'Telefon', c.phoneName ? `${c.phone} · ${c.phoneName}` : c.phone, telHref(c.phone)]);
  if (c.email) items.push(['mail', 'E-mail', c.email, `mailto:${c.email}`]);
  if (c.hours) items.push(['clock', 'Program', c.hours, null]);
  return items.map(([ic, label, value, href]) => {
    const ext = href && href.startsWith('http') ? ' target="_blank" rel="noopener"' : '';
    const v = href ? `<a href="${esc(href)}"${ext}>${esc(value)}</a>` : `<span>${esc(value)}</span>`;
    return `        <li>${icon(ic)}<div><small class="visually-hidden">${label}</small>${v}</div></li>`;
  }).join('\n');
}

function legalLines(c) {
  return [
    c.legalName,
    c.cui ? `CUI: ${c.cui}` : '',
    c.regCom ? `Nr. Reg. Com.: ${c.regCom}` : '',
    [c.address, c.city, c.country].filter(Boolean).join(', '),
  ].filter(Boolean).map(l => `<div>${esc(l)}</div>`).join('');
}

const bySlug = (slug) => PAGES.find(p => p.slug === slug);
const inGroup = (g) => PAGES.filter(p => p.group === g);

/** The header menu: home, then the main pages (Mașina, Servicii, Materiale, Proces, Contact). */
const NAV = [['/', 'Acasă', null], ...inGroup('main').map(p => [`/${p.slug}/`, p.nav, p.slug])];

/** Menu entry a page belongs to: services and parts sit under Servicii. */
const sectionOf = (page) => page.group === 'main' ? page.slug
  : page.group === 'service' || page.group === 'part' ? SERVICES : null;

/** Services sit under Servicii in the breadcrumb, parts under Servicii › Piese la comandă. */
function trail(page) {
  const up = page.group === 'part' ? [SERVICES, HUB] : page.group === 'service' ? [SERVICES] : [];
  return [['/', 'Acasă'], ...up.map(s => [`/${s}/`, bySlug(s).crumb]), [`/${page.slug}/`, page.crumb]];
}

/** Side-panel links: the page's own kind first, so the list stays short. */
function relatedOf(page) {
  const others = (list) => list.filter(p => p.slug !== page.slug);
  if (page.group === 'main') return ['Pagini utile', [...others(inGroup('main')), bySlug('pret-debitare-laser'), bySlug('fisier-dxf-debitare-laser')]];
  if (page.group === 'part') return ['Alte piese la comandă', [bySlug(HUB), ...others(inGroup('part'))]];
  if (page.group === 'guide') return ['Ghiduri și servicii', [...others(inGroup('guide')), bySlug('debitare-laser-otel'), bySlug('debitare-laser-inox'), bySlug(HUB)]];
  return ['Servicii', others(inGroup('service'))];
}

function jsonLd(page, url) {
  const c = SITE.company;
  const org = {
    '@type': 'Organization', '@id': `${SITE_URL}#organization`, name: SITE.brand, url: SITE_URL,
    logo: `${SITE_URL}assets/img/logo-promix-lc-512.png`,
    ...(c.phone ? { telephone: intlPhone(c.phone) } : {}),
    ...(c.email ? { email: c.email } : {}),
    ...(c.address ? {
      address: {
        '@type': 'PostalAddress', streetAddress: c.address,
        ...(c.city ? { addressLocality: c.city } : {}), addressCountry: 'RO',
      },
    } : {}),
  };
  const graph = [
    org,
    {
      '@type': 'WebSite', '@id': `${SITE_URL}#website`, name: SITE.brand, url: SITE_URL,
      inLanguage: 'ro', publisher: { '@id': `${SITE_URL}#organization` },
    },
    {
      '@type': page.pageType ?? 'WebPage', '@id': `${url}#webpage`, url, name: page.title, description: page.description,
      inLanguage: 'ro', isPartOf: { '@id': `${SITE_URL}#website` }, breadcrumb: { '@id': `${url}#breadcrumb` },
      ...(page.service ? { mainEntity: { '@id': `${url}#service` } } : {}),
    },
    {
      '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
      itemListElement: trail(page).map(([href, name], i) => ({
        '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${href.slice(1)}`,
      })),
    },
  ];
  if (page.service) {
    graph.push({
      '@type': 'Service', '@id': `${url}#service`, name: page.service.name, serviceType: page.service.type,
      description: page.description, url, provider: { '@id': `${SITE_URL}#organization` },
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/</g, '\\u003c');
}

/* ---------- blocks of the main pages, built from the data ---------- */
const SPEC_LABEL = {
  manufacturer: 'Producător', model: 'Model', technology: 'Tehnologie', laserPower: 'Putere laser',
  workingArea: 'Format de lucru', exchangeTable: 'Masă', control: 'Control', camera: 'Monitorizare',
  year: 'An punere în funcțiune',
};
const MATERIAL = { carbon_steel: ['Oțel carbon', 'S235 · S355 · DC01 …'], stainless_steel: ['Oțel inoxidabil', '304 · 316 …'] };
const GAS = { O2: 'Oxigen (O₂)', N2: 'Azot (N₂)' };

const BLOCKS = {
  /** Only what is verified on the nameplate and in the documentation (draft mode never applies here). */
  specs: () => `      <dl class="spec-list">\n${Object.entries(SITE.machine).filter(([, s]) => s.verified)
    .map(([k, s]) => `        <div><dt>${SPEC_LABEL[k] ?? k}</dt><dd>${esc(typeof s.value === 'object' ? s.value.ro : s.value)}</dd></div>`)
    .join('\n')}\n      </dl>`,
  /** Materials offered and validated, thicknesses read from the process charts. */
  materials: () => {
    const rows = Object.entries(SITE.materials).filter(([k, m]) => m.enabled && m.validated && CUT_PARAMS[k] && MATERIAL[k])
      .map(([k]) => `            <tr><td>${MATERIAL[k][0]}<div class="mat-sub">${MATERIAL[k][1]}</div></td>`
        + `<td class="thk-list">${CUT_PARAMS[k].map(r => r.thickness).join(' · ')}</td>`
        + `<td>${GAS[CUT_PARAMS[k][0].gas]}</td><td><span class="q-ok">Preț instant</span></td></tr>`);
    return `      <div class="table-wrap">
        <table class="mat-table">
          <thead><tr><th>Material</th><th>Grosimi (mm)</th><th>Gaz de asistare</th><th>Ofertare</th></tr></thead>
          <tbody>
${rows.join('\n')}
          </tbody>
        </table>
      </div>`;
  },
  /** One card per page of a group; vt.js grows the card into the page's hero. */
  cards: (group) => {
    const list = inGroup(group);
    return `      <div class="cards hub-cards">\n${list.map((p, i) => `        <div class="card${i === list.length - 1 && list.length % 2 ? ' card-wide' : ''}">
          <span class="card-ic">${cardIcon(p.slug)}</span>
          <h3><a href="/${p.slug}/" class="card-title-link">${esc(p.crumb)}</a></h3>
          <p>${esc(p.description)}</p>
          <span class="card-more" aria-hidden="true"><span>Detalii</span>${icon('arrow')}</span>
        </div>`).join('\n')}\n      </div>`;
  },
  /** Contact details from site-config.js only: nothing that is not configured. */
  contact: () => {
    const c = SITE.company;
    const card = (ic, label, main, sub = '') => `        <li><span class="card-ic">${icon(ic)}</span><div><small>${label}</small>${main}${sub ? `<span class="sub">${sub}</span>` : ''}</div></li>`;
    const addr = [c.address, c.city, c.country].filter(Boolean).join(', ');
    const items = [
      c.phone && card('phone', 'Telefon', `<a href="${telHref(c.phone)}">${esc(c.phone)}</a>`, c.phoneName ? `Persoană de contact: ${esc(c.phoneName)}` : ''),
      c.email && card('mail', 'E-mail', `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`),
      c.address && card('pin', 'Adresă', c.mapsUrl ? `<a href="${esc(c.mapsUrl)}" target="_blank" rel="noopener">${esc(addr)}</a>` : `<strong>${esc(addr)}</strong>`),
      c.hours && card('clock', 'Program', `<strong>${esc(c.hours)}</strong>`),
      card('upload', 'Cerere online', '<a href="/#configurator">Configuratorul de preț</a>', 'Încărcați desenul și vedeți prețul estimativ, fără cont.'),
    ].filter(Boolean);
    const legal = legalLines(c);
    return `      <ul class="contact-cards">\n${items.join('\n')}\n      </ul>${legal ? `\n      <div class="legal-lines">${legal}</div>` : ''}`;
  },
};
const fillBlocks = (body, slug) => body.replace(/^[ \t]*<!--block:([a-z]+)(?::([a-z]+))?-->[ \t]*$/gm, (m, name, arg) => {
  if (!BLOCKS[name]) throw new Error(`${slug}: unknown block ${m}`);
  return BLOCKS[name](arg);
});

export function renderPage(page) {
  const c = SITE.company;
  const url = `${SITE_URL}${page.slug}/`;
  const path = `/${page.slug}/`;
  const section = sectionOf(page);
  const nav = NAV.map(([href, label, slug]) => {
    const current = href === path ? 'page' : slug && slug === section ? 'true' : null;
    return current
      ? `      <a href="${href}" aria-current="${current}">${label}<span class="nav-ind" aria-hidden="true"></span></a>`
      : `      <a href="${href}">${label}</a>`;
  }).join('\n');
  const art = artFor(page.slug);
  const [relatedTitle, relatedPages] = relatedOf(page);
  const related = relatedPages.map(p => `        <li><a href="/${p.slug}/">${esc(p.crumb)}</a></li>`).join('\n');
  const crumbs = trail(page).map(([href, name], i, all) => i === all.length - 1
    ? `<li aria-current="page">${esc(name)}</li>`
    : `<li><a href="${href}">${esc(name)}</a></li>`).join('');
  const callBtn = c.phone
    ? `\n        <a href="${telHref(c.phone)}" class="btn btn-outline-light btn-lg">${icon('phone', 'ic ic-lead')}<span>Sunați: ${esc(phoneLine(c))}</span></a>`
    : '';
  const asideCall = c.phone
    ? `\n        <p class="aside-call">${icon('phone')}<a href="${telHref(c.phone)}">${esc(phoneLine(c))}</a></p>`
    : '';
  const footerLinks = (g) => inGroup(g).map(p => `      <a href="/${p.slug}/">${esc(p.footer ?? p.nav ?? p.crumb)}</a>`).join('\n');
  const legal = legalLines(c);

  return `<!doctype html>
<html lang="ro">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(page.title)}</title>
  <meta name="description" content="${esc(page.description)}">
  <link rel="canonical" href="${url}">
  <meta name="theme-color" content="#13683F">
  <meta property="og:title" content="${esc(page.title)}">
  <meta property="og:description" content="${esc(page.description)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${url}">
  <meta property="og:locale" content="ro_RO">
  <meta property="og:image" content="${SITE_URL}assets/media/og-promix-lc.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Capul laser HSG al mașinii Promix LC în timpul tăierii">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="/assets/fonts/montserrat-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/montserrat-latin-ext-700-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/inter-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/css/site.css">
  <link rel="expect" href="#main" blocking="render">
  <script src="/assets/js/vt.js"></script>
  <script type="module" src="/assets/js/page.js"></script>
  <script type="application/ld+json">
${jsonLd(page, url)}
  </script>
</head>
<body class="subpage">
<a class="skip" href="#main">Sari la conținut</a>

<svg class="sprite" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
${Object.entries(SPRITE).map(([k, d]) => `  <symbol id="i-${k}" viewBox="0 0 24 24">${d}</symbol>`).join('\n')}
</svg>

<header class="site-header" id="header">
  <div class="wrap header-row">
    <a href="/" class="brand" aria-label="Promix LC — acasă">
      <img src="/assets/img/logo-promix-lc.svg" alt="Promix LC — Laser Cutting" width="166" height="56">
    </a>
    <nav class="nav" id="nav" aria-label="Principal">
${nav}
    </nav>
    <div class="header-actions">
      <a href="/#configurator" class="btn btn-primary btn-sm header-cta">Calculează prețul</a>
      <button type="button" class="menu-btn" id="menuBtn" aria-controls="nav" aria-expanded="false" aria-label="Meniu">${icon('menu')}</button>
    </div>
  </div>
</header>

<main id="main">
  <section class="page-hero${art ? ' has-art' : ''}">
    <div class="wrap">
      <nav class="crumbs" aria-label="Unde vă aflați">
        <ol>${crumbs}</ol>
      </nav>
      <p class="kicker kicker-light">${page.kicker}</p>
      <h1>${page.h1}</h1>
      <p class="page-lead">${page.lead}</p>
      <div class="cta-row">
        <a href="/#configurator" class="btn btn-primary btn-lg"><span>${page.cta ?? 'Încarcă DXF și vezi prețul'}</span>${icon('arrow')}</a>${callBtn}
      </div>${art ? `\n      <div class="hero-art" aria-hidden="true">${art}</div>` : ''}
    </div>
  </section>

  <div class="wrap page-grid">
    <article class="prose">
${fillBlocks(page.body, page.slug).trim()}
    </article>
    <aside class="page-aside">
      <div class="aside-card">
        <p class="aside-title">${icon('upload')}<span>Preț estimativ pe loc</span></p>
        <p>Încărcați fișierul DXF și vedeți lungimea de tăiere, numărul de străpungeri și prețul. Oferta finală o confirmă un specialist.</p>
        <a href="/#configurator" class="btn btn-white btn-block"><span>Calculează prețul</span>${icon('arrow')}</a>${asideCall}
      </div>
      <nav class="aside-links" aria-label="Alte pagini">
        <p class="aside-title"><span>${relatedTitle}</span></p>
        <ul>
${related}
        </ul>
      </nav>
    </aside>
  </div>

  <section class="cta-band" id="contact">
    <div class="wrap">
      <h2>${page.ctaTitle ?? 'Aveți un desen? Primiți prețul estimativ acum.'}</h2>
      <p>Trimiteți desenele prin configuratorul online, fără cont. Pentru proiecte complexe sau comenzi recurente, sunați-ne direct.</p>
      <div class="cta-actions">
        <a href="/#configurator" class="btn btn-white btn-lg"><span>Cere o ofertă</span>${icon('arrow')}</a>${callBtn}
      </div>
    </div>
  </section>
</main>

<footer class="site-footer">
  <div class="wrap footer-grid">
    <div class="footer-brand">
      <img src="/assets/img/logo-promix-lc-dark.svg" alt="Promix LC — Laser Cutting" width="136" height="46">
      <p>Tăiere laser industrială în județul Neamț · oțel carbon · oțel inoxidabil · piese la comandă</p>
      <div class="footer-legal">${legal}</div>
    </div>
    <nav class="footer-col" aria-label="Navigare">
      <h3>Navigare</h3>
      <a href="/">Acasă</a>
${footerLinks('main')}
      <a href="/#configurator">Calculează prețul</a>
${footerLinks('guide')}
    </nav>
    <nav class="footer-col" aria-label="Servicii">
      <h3>Servicii</h3>
${footerLinks('service')}
    </nav>
    <nav class="footer-col" aria-label="Piese">
      <h3>Piese</h3>
${footerLinks('part')}
    </nav>
    <div class="footer-col">
      <h3>Contact</h3>
      <ul class="contact-list">
${contactItems(c)}
      </ul>
    </div>
  </div>
  <div class="wrap footer-bottom">
    <span>© <span id="year">2026</span> Promix LC. Toate drepturile rezervate.</span>
    <span>Date tehnice de referință: tabele de proces HSG, v25.03 V2.0.</span>
  </div>
</footer>
</body>
</html>
`;
}

export function renderSitemap() {
  const locs = [SITE_URL, ...PAGES.map(p => `${SITE_URL}${p.slug}/`)];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${locs.map(l => `  <url>\n    <loc>${l}</loc>\n  </url>`).join('\n')}
</urlset>
`;
}

/** Every generated file: [path relative to public/, content]. */
export function renderAll() {
  return [
    ...PAGES.map(p => [`${p.slug}/index.html`, renderPage(p)]),
    ['sitemap.xml', renderSitemap()],
  ];
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const check = process.argv.includes('--check');
  let stale = 0;
  for (const [rel, content] of renderAll()) {
    const file = new URL(rel, PUBLIC);
    if (check) {
      const cur = await readFile(file, 'utf8').catch(() => '');
      if (cur !== content) { console.error(`out of date: public/${rel}`); stale++; }
      continue;
    }
    await mkdir(new URL('.', file), { recursive: true });
    await writeFile(file, content);
    console.log(`wrote public/${rel}`);
  }
  if (stale) { console.error('Run: node tools/pages/build-pages.mjs'); process.exit(1); }
}
