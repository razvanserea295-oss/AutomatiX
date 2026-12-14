/**
 * Page bootstrap: language, config-driven sections (specs, materials, contact),
 * navigation, scroll reveals, factory video/photos and the configurator.
 */
import { SITE } from './site-config.js';
import { CUT_PARAMS, thicknessesFor } from './cut-params.js';
import { applyLang, initialLang, t, getLang, onLangChange } from './i18n.js';
import { initMedia } from './media.js';
import { initConfigurator } from './configurator.js';
import { initMorph, initPointerLight } from './motion.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const draft = SITE.draftMode;
const show = (spec) => spec && (spec.verified || draft);
const val = (v) => (v && typeof v === 'object' ? v[getLang()] ?? v.ro : v);

function tbcTag() {
  const s = document.createElement('span');
  s.className = 'tbc';
  s.textContent = t('tbc');
  return s;
}

/* ---------------- machine specs ---------------- */
function renderSpecs() {
  const dl = $('#specList');
  dl.replaceChildren();
  for (const [key, spec] of Object.entries(SITE.machine)) {
    if (!show(spec)) continue;
    const dt = document.createElement('dt');
    dt.textContent = t(`spec.${key}`);
    const dd = document.createElement('dd');
    dd.append(val(spec.value));
    if (!spec.verified) { dd.append(tbcTag()); if (spec.note) dd.title = spec.note; }
    const row = document.createElement('div');
    row.className = 'spec';
    row.append(dt, dd);
    dl.append(row);
  }
  // hero stat tiles tied to a spec
  $$('[data-spec-stat]').forEach(li => {
    const spec = SITE.machine[li.dataset.specStat];
    li.hidden = !show(spec);
    // The value is not in the HTML, so an unverified figure never reaches the page source.
    const strong = li.querySelector('strong');
    if (li.hidden) strong.replaceChildren();
    else {
      const [num, ...unit] = String(spec.value).split(/\s+/);
      const small = document.createElement('small');
      small.textContent = unit.join(' ');
      strong.replaceChildren(num, small);
    }
    li.querySelector('.tbc')?.remove();
    if (spec && !spec.verified && draft) li.querySelector('span').after(tbcTag());
  });
}

/* ---------------- materials ---------------- */
function renderMaterials() {
  const MAX = 40;
  const ranges = $('#ranges');
  ranges.replaceChildren();
  const tbody = $('#matTable tbody');
  tbody.replaceChildren();
  const mats = Object.entries(SITE.materials).filter(([, m]) => m.enabled && (m.validated || draft));

  for (const [key, m] of mats) {
    const thk = CUT_PARAMS[key] ? thicknessesFor(key) : [];
    const gas = CUT_PARAMS[key]?.[0]?.gas;
    const chart = m.validated && thk.length;

    // range bar
    const row = document.createElement('div');
    row.className = 'range-row';
    const label = document.createElement('div');
    label.className = 'range-label';
    label.textContent = t(`mat.${key}`);
    const sub = document.createElement('small');
    sub.textContent = chart ? `${thk[0]}–${thk[thk.length - 1]} mm · ${t(`gas.${gas}`)}` : t('range.pending');
    label.append(sub);
    if (!m.validated) label.append(' ', tbcTag());
    const track = document.createElement('div');
    track.className = 'range-track';
    const fill = document.createElement('div');
    fill.className = 'range-fill' + (chart ? '' : ' pending');
    if (chart) {
      fill.style.left = `${(thk[0] / MAX) * 100}%`;
      fill.style.right = `${100 - (thk[thk.length - 1] / MAX) * 100}%`;
      for (const v of thk) {
        const tick = document.createElement('span');
        tick.className = 'range-tick';
        tick.style.left = `${(v / MAX) * 100}%`;
        tick.title = `${v} mm`;
        track.append(tick);
      }
    } else { fill.style.left = '0%'; fill.style.right = '0%'; }
    track.prepend(fill);
    row.append(label, track);
    ranges.append(row);

    // table row
    const tr = document.createElement('tr');
    const cells = [
      t(`mat.${key}`),
      chart ? thk.join(' · ') : '—',
      SITE.machine.laserPower.verified && chart ? `${t('tech.fiber')} ${SITE.machine.laserPower.value}` : t('tech.fiber'),
      chart ? t(`gas.${gas}`) : '—',
      chart ? t('quote.instant') : t('quote.request'),
    ];
    cells.forEach((c, i) => {
      const td = document.createElement('td');
      if (i === 1) td.className = 'thk-list';
      if (i === 4) { const s = document.createElement('span'); s.className = chart ? 'q-ok' : 'q-req'; s.textContent = c; td.append(s); }
      else td.textContent = c;
      if (i === 0) { const sm = document.createElement('div'); sm.className = 'mat-sub'; sm.textContent = t(`mat.${key}.sub`); td.append(sm); }
      tr.append(td);
    });
    tbody.append(tr);
  }
  const scale = document.createElement('div');
  scale.className = 'range-scale';
  for (const v of [0, 5, 10, 15, 20, 25, 30, 35, 40]) {
    const s = document.createElement('span');
    s.style.left = `${(v / MAX) * 100}%`;
    s.textContent = v === 40 ? '40 mm' : String(v);
    scale.append(s);
  }
  ranges.append(scale);

  // aluminium service card
  $$('[data-material-card]').forEach(card => {
    const m = SITE.materials[card.dataset.materialCard];
    card.hidden = !(m?.enabled && (m.validated || draft));
  });
  // An odd number of service cards (aluminium hidden: 7) would leave a hole in the
  // 2- and 4-column grids, so the last one spans two columns.
  const shown = $$('.cards > .card:not(.card-cta)').filter(c => !c.hidden);
  shown.forEach(c => c.classList.remove('card-wide'));
  if (shown.length % 2) shown.at(-1).classList.add('card-wide');
}

/* ---------------- contact + footer ---------------- */
// tel: link for a configured number. A Romanian national number (0729 770 003)
// becomes +40729770003, so the button also dials correctly from abroad.
function telHref(phone) {
  const n = phone.replace(/[^+0-9]/g, '');
  if (n.startsWith('00')) return `tel:+${n.slice(2)}`;
  if (n.startsWith('0')) return `tel:+40${n.slice(1)}`;
  return `tel:${n}`;
}

function renderContact() {
  const c = SITE.company;
  const ul = $('#contactList');
  ul.replaceChildren();
  const items = [
    ['pin', 'contact.address', [c.address, c.city, c.country].filter(Boolean).join(', '), c.mapsUrl || null, !c.address],
    ['phone', 'contact.phone', c.phone && c.phoneName ? `${c.phone} · ${c.phoneName}` : c.phone, c.phone ? telHref(c.phone) : null, !c.phone],
    ['mail', 'contact.email', c.email, c.email ? `mailto:${c.email}` : null, !c.email],
    ['clock', 'contact.hours', c.hours, null, !c.hours],
  ];
  for (const [ic, label, value, href, missing] of items) {
    if (missing && !draft) continue;
    const li = document.createElement('li');
    li.innerHTML = `<svg class="ic"><use href="#i-${ic}"/></svg>`;
    const box = document.createElement('div');
    const sm = document.createElement('small');
    sm.className = 'visually-hidden';
    sm.textContent = t(label);
    box.append(sm);
    if (missing) { const s = document.createElement('span'); s.className = 'placeholder'; s.textContent = t('contact.todo'); box.append(s); }
    else if (href) { const a = document.createElement('a'); a.href = href; a.textContent = value; if (href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; } box.append(a); }
    else { const s = document.createElement('span'); s.textContent = value; box.append(s); }
    li.append(box);
    ul.append(li);
  }

  // Call button next to "Cere o ofertă" once a phone number is configured.
  const call = $('#ctaPhone');
  call.hidden = !c.phone;
  if (c.phone) {
    call.href = telHref(c.phone);
    $('#ctaPhoneText').textContent = `${t('contact.call')}: ${c.phone}${c.phoneName ? ` (${c.phoneName})` : ''}`;
  }

  const f = $('#footerLegal');
  f.replaceChildren();
  const lines = [
    c.legalName,
    c.cui ? `${t('legal.cui')}: ${c.cui}` : '',
    c.regCom ? `${t('legal.reg')}: ${c.regCom}` : '',
    [c.address, c.city, c.country].filter(Boolean).join(', '),
  ].filter(Boolean);
  for (const l of lines) { const d = document.createElement('div'); d.textContent = l; f.append(d); }
  if (!c.legalName && draft) { const d = document.createElement('div'); d.className = 'placeholder'; d.textContent = `${t('legal.cui')} / ${t('legal.reg')} — ${t('contact.todo')}`; f.prepend(d); }
}

/* ---------------- decorative part drawings ---------------- */
function drawParts() {
  const gear = $('#gearPath');
  if (gear) {
    const n = 14, ro = 50, rr = 42, cx = 60, cy = 60;
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const w = (Math.PI * 2) / n;
      const pts = [[rr, a], [ro, a + w * 0.18], [ro, a + w * 0.48], [rr, a + w * 0.66]];
      pts.forEach(([r, ang], j) => { d += `${i === 0 && j === 0 ? 'M' : 'L'}${(cx + r * Math.cos(ang)).toFixed(1)} ${(cy + r * Math.sin(ang)).toFixed(1)}`; });
    }
    gear.setAttribute('d', d + 'Z');
  }
  const perf = $('#perfHoles');
  if (perf) {
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
      const x = 24 + c * 12 + (r % 2 ? 6 : 0), y = 34 + r * 13;
      if (x > 100) continue;
      const ci = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      ci.setAttribute('cx', x); ci.setAttribute('cy', y); ci.setAttribute('r', 3.6); ci.setAttribute('pathLength', '1');
      perf.append(ci);
    }
  }
}

/* ---------------- navigation + reveal ---------------- */
function initNav() {
  const header = $('#header');
  const onScroll = () => header.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const nav = $('#nav');
  const btn = $('#menuBtn');
  btn.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); } });

  const links = $$('#nav a');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${e.target.id}`));
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['top', 'machine', 'services', 'materials', 'configurator', 'process', 'parts', 'contact'].forEach(id => { const s = document.getElementById(id); if (s) io.observe(s); });

  $$('[data-lang]').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));
}

function initReveal() {
  const els = $$('.reveal');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach(e => e.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  els.forEach((e, i) => { e.style.transitionDelay = `${Math.min(i % 4, 3) * 70}ms`; io.observe(e); });
}

function renderAll() { renderSpecs(); renderMaterials(); renderContact(); }

/* ---------------- boot ---------------- */
$('#year').textContent = String(new Date().getFullYear());
$$('[data-draft-only]').forEach(n => { n.hidden = !draft; });
$('#draftPill').hidden = !draft;
$('#draftClose').addEventListener('click', () => { $('#draftPill').hidden = true; });
drawParts();
initNav();
onLangChange(renderAll);
initConfigurator();
applyLang(initialLang());
renderAll();
initReveal();
initMorph();
initPointerLight();
initMedia();
