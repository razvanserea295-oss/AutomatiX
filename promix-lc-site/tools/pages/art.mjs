/**
 * Line drawings for the page heroes. Part pages get the same drawing as their
 * figure in the home page's "Ce tăiem" section, so the figure can morph into
 * it when the visitor opens the page (View Transitions, see assets/js/vt.js).
 * Service and guide pages get the icon of their home card.
 *
 * Every shape carries pathLength="1" so the stylesheet can "cut" it in with a
 * stroke-dash animation, and the outer contour has class "contour" so the
 * laser spot can travel along it.
 */
import { readFileSync } from 'node:fs';

const f1 = (n) => Number(n.toFixed(1));

function gearPath() {
  const n = 14, ro = 50, rr = 42, cx = 60, cy = 60, w = (Math.PI * 2) / n;
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    [[rr, a], [ro, a + w * 0.18], [ro, a + w * 0.48], [rr, a + w * 0.66]].forEach(([r, ang], j) => {
      d += `${i === 0 && j === 0 ? 'M' : 'L'}${f1(cx + r * Math.cos(ang))} ${f1(cy + r * Math.sin(ang))}`;
    });
  }
  return `${d}Z`;
}

function perfHoles() {
  const out = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
    const x = 24 + c * 12 + (r % 2 ? 6 : 0), y = 34 + r * 13;
    if (x <= 100) out.push(`<circle cx="${x}" cy="${y}" r="3.6"/>`);
  }
  return out.join('');
}

const bolts = [[60, 27], [83.3, 36.7], [93, 60], [83.3, 83.3], [60, 93], [36.7, 83.3], [27, 60], [36.7, 36.7]]
  .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join('');

/** [outer contour path, inner features] in a 120 × 120 box. */
const PARTS = {
  flange: ['M60 14a46 46 0 1 1 0 92a46 46 0 1 1 0-92z', `<circle cx="60" cy="60" r="20"/>${bolts}`],
  bracket: ['M16 20h88v26H62v54H16z', '<rect x="26" y="27" width="22" height="10" rx="5"/><rect x="74" y="27" width="22" height="10" rx="5"/><circle cx="32" cy="76" r="6"/><circle cx="32" cy="58" r="6"/>'],
  base: ['M18 14h84a4 4 0 0 1 4 4v84a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4z', '<circle cx="28" cy="28" r="6"/><circle cx="92" cy="28" r="6"/><circle cx="28" cy="92" r="6"/><circle cx="92" cy="92" r="6"/><rect x="44" y="44" width="32" height="32" rx="3"/>'],
  gusset: ['M18 104V16h12l74 76v12z', '<circle cx="40" cy="80" r="9"/>'],
  gear: [gearPath(), '<circle cx="60" cy="60" r="12"/><rect x="56" y="44" width="8" height="6"/>'],
  perf: ['M15 22h90a3 3 0 0 1 3 3v70a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V25a3 3 0 0 1 3-3z', perfHoles()],
};

const withLength = (svg) => svg.replace(/<(circle|rect|path)\b/g, '<$1 pathLength="1"');

function partArt(kind) {
  const [contour, inner] = PARTS[kind];
  return `<svg class="art-part" viewBox="0 0 120 120">`
    + `<path class="contour" pathLength="1" d="${contour}"/>`
    + `<g class="inner">${withLength(inner)}</g>`
    + `<circle class="spot" r="2.4"><animateMotion dur="5s" begin="1.6s" repeatCount="indefinite" rotate="auto" path="${contour}"/></circle>`
    + `</svg>`;
}

/** Icons of the home page's service cards, read from its sprite so they stay identical. */
const homeHtml = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
function icon(name) {
  const m = homeHtml.match(new RegExp(`<symbol id="i-${name}" viewBox="0 0 24 24">([\\s\\S]*?)</symbol>`));
  if (!m) throw new Error(`icon i-${name} is not in the home page sprite`);
  return m[1];
}

const iconArt = (name) => `<svg class="art-icon" viewBox="0 0 24 24">${withLength(icon(name))}</svg>`;

/** Drawing per page slug: a home-page icon, or the part's contour. */
const ICON_OF = {
  'masina-debitare-laser': 'chip',
  'servicii-debitare-laser': 'grid',
  'materiale-grosimi-tabla': 'gas',
  'cum-lucram': 'check',
  contact: 'phone',
  'debitare-laser-otel': 'layers',
  'debitare-laser-inox': 'shield',
  'indoire-tabla-abkant': 'bend',
  'piese-metalice-la-comanda': 'target',
  'prototipuri-debitare-laser': 'flask',
  'productie-serie-piese-metalice': 'repeat',
  'repere-metalice-utilaje-echipamente': 'factory',
  'pret-debitare-laser': 'ruler',
  'fisier-dxf-debitare-laser': 'file',
};
const PART_OF = {
  'flanse-taiate-laser': 'flange',
  'placi-de-baza-ancoraj': 'base',
  'gusee-rigidizari-metalice': 'gusset',
  'suporti-console-metalice': 'bracket',
  'discuri-roti-capace-metalice': 'gear',
  'tabla-perforata-la-comanda': 'perf',
};

/** Large drawing in the page hero, cut in by the "laser" on first paint. */
export const artFor = (slug) => PART_OF[slug] ? partArt(PART_OF[slug]) : ICON_OF[slug] ? iconArt(ICON_OF[slug]) : '';

/** Small static version for a card that links to the page (the Servicii page). */
export function cardIcon(slug) {
  if (PART_OF[slug]) {
    const [contour, inner] = PARTS[PART_OF[slug]];
    return `<svg class="ic art-mini" viewBox="0 0 120 120" aria-hidden="true"><path d="${contour}"/><g class="inner">${inner}</g></svg>`;
  }
  return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${icon(ICON_OF[slug] ?? 'arrow')}</svg>`;
}
