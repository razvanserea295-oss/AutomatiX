/**
 * Configurator: CAD upload → BOM → live estimate → order request.
 *
 * DXF files are parsed in the browser (dxf.js / geometry.js); every other format
 * becomes a "manual review" line. Prices come from pricing.js with the public
 * selling tariffs; the server re-computes everything on submit.
 */
import { SITE } from './site-config.js';
import { PRICING } from './pricing-config.js';
import { thicknessesFor, lookupParams } from './cut-params.js';
import { priceOrder } from './pricing.js';
import { analyzeDxf, contoursToSvgPath } from './geometry.js';
import { t, getLang, onLangChange } from './i18n.js';

/** Number before a plural noun: Romanian adds "de" from 20 on ("20 de poziții"). */
const nr = (n) => (getLang() === 'ro' && (n % 100 >= 20 || (n > 0 && n % 100 === 0)) ? `${n} de` : String(n));

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return n;
};
const icon = (id) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('class', 'ic');
  const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  u.setAttribute('href', `#i-${id}`);
  s.appendChild(u);
  return s;
};

const CHART_MATERIALS = ['carbon_steel', 'stainless_steel'];
const ACCEPT = SITE.upload.accept;
const MAX_BYTES = SITE.upload.maxFileMb * 1024 * 1024;
const MAX_TOTAL = SITE.upload.maxTotalMb ? SITE.upload.maxTotalMb * 1024 * 1024 : 0;

const state = {
  lines: [],
  supply: 'client',
  deburring: false,
  urgent: false,
  currency: 'RON',
  defMaterial: 'carbon_steel',
  defThickness: 3,
  result: null,
  step: 1,
  submitting: false,
};
let seq = 0;

/* ---------------- formatting ---------------- */
const locale = () => (getLang() === 'en' ? 'en-GB' : 'ro-RO');
function money(ron) {
  const eur = state.currency === 'EUR';
  const v = eur ? ron / PRICING.eurRate : ron;
  return new Intl.NumberFormat(locale(), { style: 'currency', currency: eur ? 'EUR' : 'RON', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
}
const num = (v, d = 0) => new Intl.NumberFormat(locale(), { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
function duration(min) {
  if (!(min > 0)) return '—';
  const s = Math.round(min * 60);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : m ? `${m} min ${String(sec).padStart(2, '0')} s` : `${sec} s`;
}

/* ---------------- materials available in the UI ---------------- */
function materialOptions() {
  const list = [...CHART_MATERIALS];
  const al = SITE.materials.aluminium;
  if (al?.enabled && (al.validated || SITE.draftMode)) list.push('aluminium');
  list.push('other');
  return list;
}
const isChart = (m) => CHART_MATERIALS.includes(m);

/* ---------------- file name hints ---------------- */
function guessFromName(name) {
  const out = {};
  const n = name.toLowerCase();
  if (/inox|stainless|aisi|\b30[46]l?\b|\b316l?\b|1\.4301|1\.4404/.test(n)) out.material = 'stainless_steel';
  else if (/\balu|almg|\b5754\b|\b6082\b|\b1050\b/.test(n)) out.material = 'aluminium';
  else if (/s235|s275|s355|dc0\d|otel|steel|st37|st52|hardox|s420|s460/.test(n)) out.material = 'carbon_steel';
  const m = n.match(/(?:^|[^0-9.])(\d{1,2}(?:[.,]\d)?)\s*mm/) || n.match(/(?:^|[_\- ])t\s?(\d{1,2}(?:[.,]\d)?)(?=[_\- .]|$)/);
  if (m) out.thickness = Number(m[1].replace(',', '.'));
  return out;
}

/* ---------------- adding files ---------------- */
async function addFiles(fileList) {
  const errs = [];
  const files = [...fileList];
  for (const f of files) {
    const ext = (f.name.match(/\.[^.]+$/)?.[0] || '').toLowerCase();
    if (!ACCEPT.includes(ext)) { errs.push(`${f.name}: ${t('err.extension')}`); continue; }
    if (f.size > MAX_BYTES) { errs.push(`${f.name}: ${t('err.too_large')} (> ${SITE.upload.maxFileMb} MB)`); continue; }
    if (state.lines.length >= SITE.upload.maxFiles) { errs.push(`${f.name}: ${t('err.too_many')} (max ${SITE.upload.maxFiles})`); continue; }
    if (MAX_TOTAL && state.lines.reduce((a, l) => a + (l.file?.size || 0), f.size) > MAX_TOTAL) { errs.push(`${f.name}: ${t('err.total')} (max ${SITE.upload.maxTotalMb} MB)`); continue; }
    if (state.lines.some(l => l.fileName === f.name && l.file?.size === f.size)) { errs.push(`${f.name}: ${t('err.dup')}`); continue; }
    const g = guessFromName(f.name);
    const material = g.material && materialOptions().includes(g.material) ? g.material : state.defMaterial;
    let thickness = state.defThickness;
    if (g.thickness && (!isChart(material) || thicknessesFor(material).includes(g.thickness))) thickness = g.thickness;
    else if (isChart(material) && !thicknessesFor(material).includes(thickness)) thickness = thicknessesFor(material)[0];
    const line = {
      id: `L${++seq}`,
      file: f,
      fileName: f.name,
      ext,
      name: f.name.replace(/\.[^.]+$/, '').slice(0, 120),
      status: ext === '.dxf' ? 'analyzing' : 'manual',
      analysis: null,
      dxfText: null,
      svgPath: null,
      material,
      thickness,
      grade: '',
      qty: 1,
      units: null,
      bending: false,  // press brake bending after cutting (quoted manually)
      bends: null,     // bends per piece, optional
    };
    state.lines.push(line);
    renderRow(line);
    if (ext === '.dxf') analyzeLine(line);
  }
  const box = $('#fileErrors');
  box.hidden = errs.length === 0;
  box.textContent = errs.join(' · ');
  update();
}

async function analyzeLine(line) {
  try {
    if (!line.dxfText) line.dxfText = await line.file.text();
    await new Promise(r => setTimeout(r, 0));
    const a = analyzeDxf(line.dxfText, { unitOverride: line.units || undefined });
    line.analysis = a;
    line.status = a.cutLengthMm > 0 ? 'ready' : 'manual';
    line.svgPath = a.contours?.length ? contoursToSvgPath(a.contours, a.bbox, 100) : null;
    if (!line.units) line.units = a.units === 'unitless' ? null : a.units;
  } catch (e) {
    console.warn('DXF analysis failed', e);
    line.analysis = { warnings: ['parse_error'] };
    line.status = 'manual';
  }
  renderRow(line);
  update();
}

/* ---------------- BOM rows ---------------- */
const rowRefs = new Map();

function thicknessControl(line) {
  const wrap = el('span', { class: 'thk-ctl' });
  if (isChart(line.material)) {
    const sel = el('select', { 'aria-label': t('csv.thickness') });
    const list = thicknessesFor(line.material);
    for (const v of list) sel.append(el('option', { value: v, text: `${num(v, v % 1 ? 1 : 0)} mm` }));
    sel.append(el('option', { value: 'other', text: t('thk.other') }));
    const onList = list.includes(Number(line.thickness));
    sel.value = onList ? String(line.thickness) : 'other';
    sel.addEventListener('change', () => {
      if (sel.value === 'other') { line.thicknessOther = true; line.thickness = null; } else { line.thicknessOther = false; line.thickness = Number(sel.value); }
      renderRow(line); update();
    });
    wrap.append(sel);
    if (!onList || line.thicknessOther) wrap.append(numberThk(line));
  } else {
    wrap.append(numberThk(line));
  }
  return wrap;
}
function numberThk(line) {
  const inp = el('input', { type: 'number', min: '0.1', max: '100', step: '0.1', inputmode: 'decimal', placeholder: 'mm', 'aria-label': t('csv.thickness'), value: line.thickness ?? '' });
  inp.addEventListener('input', () => { const v = Number(inp.value); line.thickness = v > 0 ? v : null; update(); });
  return inp;
}

function renderRow(line) {
  const list = $('#bomList');
  const old = rowRefs.get(line.id)?.li;
  const li = el('li', { class: 'bom-row', 'data-id': line.id });

  // part cell
  const thumb = el('div', { class: 'thumb' });
  if (line.status === 'analyzing') thumb.append(el('span', { class: 'spinner' }));
  else if (line.svgPath) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 100 100');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', line.svgPath);
    s.appendChild(p);
    thumb.append(s);
  } else thumb.append(el('span', { class: 'ext', text: line.ext.slice(1).toUpperCase() }));
  const nameIn = el('input', { value: line.name, maxlength: '120', 'aria-label': t('csv.part') });
  nameIn.addEventListener('input', () => { line.name = nameIn.value; });
  const nameBox = el('div', { class: 'part-name' }, nameIn, el('div', { class: 'part-file', title: line.fileName, text: line.fileName }));

  // geometry cell (filled by updateRow)
  const geo = el('div', { class: 'geo' });

  // material cell
  const matSel = el('select', { 'aria-label': t('csv.material') });
  for (const m of materialOptions()) matSel.append(el('option', { value: m, text: t(`mat.${m}`) }));
  matSel.value = line.material;
  matSel.addEventListener('change', () => {
    line.material = matSel.value;
    if (isChart(line.material) && !thicknessesFor(line.material).includes(Number(line.thickness))) line.thickness = thicknessesFor(line.material)[0];
    line.thicknessOther = false;
    renderRow(line); update();
  });
  const grade = el('input', { class: 'grade', value: line.grade, maxlength: '60', placeholder: t('grade.ph'), 'aria-label': t('csv.grade') });
  grade.addEventListener('input', () => { line.grade = grade.value; });
  const matCell = el('div', { class: 'mat-cell' }, matSel, thicknessControl(line), grade);
  if (line.ext === '.dxf' && line.analysis && (line.analysis.units === 'unitless' || (line.units && line.units !== 'mm'))) {
    const u = el('select', { class: 'units', 'aria-label': t('units.label') });
    for (const k of ['mm', 'cm', 'in']) u.append(el('option', { value: k, text: `${t('units.label')}: ${t(`units.${k}`)}` }));
    u.value = line.units || 'mm';
    u.addEventListener('change', () => { line.units = u.value; line.status = 'analyzing'; renderRow(line); analyzeLine(line); });
    matCell.append(u);
  }
  matCell.append(bendControl(line));

  // qty
  const qtyIn = el('input', { type: 'number', min: '1', max: String(PRICING.quantity.max), step: '1', inputmode: 'numeric', value: line.qty, 'aria-label': t('csv.qty') });
  const setQty = (v) => { line.qty = Math.max(1, Math.min(PRICING.quantity.max, Math.round(Number(v) || 1))); qtyIn.value = line.qty; update(); };
  qtyIn.addEventListener('change', () => setQty(qtyIn.value));
  qtyIn.addEventListener('input', () => { const v = Number(qtyIn.value); if (Number.isInteger(v) && v >= 1) { line.qty = Math.min(v, PRICING.quantity.max); update(); } });
  const qtyCell = el('div', { class: 'qty-cell' }, el('div', { class: 'qty' },
    el('button', { type: 'button', 'aria-label': '−', onclick: () => setQty(line.qty - 1) }, icon('minus')),
    qtyIn,
    el('button', { type: 'button', 'aria-label': '+', onclick: () => setQty(line.qty + 1) }, icon('plus'))));

  const price = el('div', { class: 'price-cell' });
  const del = el('button', { type: 'button', class: 'del', 'aria-label': `✕ ${line.fileName}`, onclick: () => removeLine(line.id) }, icon('trash'));

  li.append(thumb, nameBox, geo, matCell, qtyCell, price, del);
  rowRefs.set(line.id, { li, geo, price });
  if (old) old.replaceWith(li); else list.append(li);
  updateRow(line);
}

/** "Press brake bending" switch + optional bends per piece. Bending is never priced automatically. */
function bendControl(line) {
  const chk = el('input', { type: 'checkbox', checked: line.bending });
  const count = el('input', {
    type: 'number', class: 'bend-count', min: '1', max: '50', step: '1', inputmode: 'numeric',
    placeholder: t('bend.optional'), 'aria-label': t('bend.count'), value: line.bends ?? undefined,
  });
  const qtyBox = el('span', { class: 'bend-qty', hidden: !line.bending }, count, el('span', { text: t('bend.count_ph') }));
  chk.addEventListener('change', () => {
    line.bending = chk.checked;
    if (!line.bending) { line.bends = null; count.value = ''; }
    qtyBox.hidden = !line.bending;
    update();
  });
  const setCount = () => {
    const v = Number(count.value);
    line.bends = count.value !== '' && Number.isInteger(v) && v >= 1 && v <= 50 ? v : null;
  };
  count.addEventListener('input', setCount);
  count.addEventListener('change', () => { setCount(); count.value = line.bends ?? ''; });
  return el('div', { class: 'bend' }, el('label', { class: 'bend-toggle' }, chk, el('span', { text: t('bend.toggle') })), qtyBox);
}

function removeLine(id) {
  state.lines = state.lines.filter(l => l.id !== id);
  rowRefs.get(id)?.li.remove();
  rowRefs.delete(id);
  update();
}

function updateRow(line) {
  const refs = rowRefs.get(line.id);
  if (!refs) return;
  const r = state.result?.lines.find(x => x.id === line.id);
  const a = line.analysis;
  const geo = refs.geo;
  geo.replaceChildren();
  if (line.status === 'analyzing') geo.append(t('st.analyzing'));
  else if (a && a.cutLengthMm > 0) {
    const items = [
      [t('geo.cut'), `${num(a.cutLengthMm / 1000, 2)} m`],
      [t('geo.pierces'), String(a.pierces)],
      [t('geo.size'), `${num(a.bbox.width, 0)} × ${num(a.bbox.height, 0)} mm`],
    ];
    if (r?.status === 'priced') items.push([t('geo.weight'), `${num(r.partWeightKg, 2)} kg`], [t('geo.time'), duration(r.timePerPartMin.total)]);
    geo.append(el('div', { class: 'geo-items' }, ...items.map(([k, v]) => el('span', {}, `${k} `, el('b', { text: v })))));
    const chips = el('div', { class: 'chips' });
    if (a.holeCount) chips.append(el('span', { class: 'chip ok', text: `${a.holeCount} ${t('chip.holes')}` }));
    for (const w of a.warnings || []) if (w !== 'no_geometry') chips.append(el('span', { class: 'chip warn', text: t(`warn.${w}`) }));
    if (chips.childNodes.length) geo.append(chips);
  } else if (a?.warnings?.length) {
    const chips = el('div', { class: 'chips' });
    for (const w of a.warnings) chips.append(el('span', { class: 'chip warn', text: t(`warn.${w}`) }));
    geo.append(chips);
  } else geo.append(el('span', { class: 'muted', text: line.ext.slice(1).toUpperCase() }));

  const price = refs.price;
  price.replaceChildren();
  if (line.status === 'analyzing') price.append(el('span', { class: 'spinner' }));
  else if (r?.status === 'priced') price.append(el('div', { class: 'total', text: money(r.lineTotal) }), el('div', { class: 'unit', text: `${money(r.unitPrice)}${t('st.piece')}` }));
  else price.append(el('div', { class: 'manual', text: t('st.manual') }), r?.reason ? el('span', { class: 'why', text: t(`reason.${r.reason}`) }) : null);
  if (line.bending && line.status !== 'analyzing') price.append(el('span', { class: 'why bend-extra', text: t('bend.extra') }));
}

/* ---------------- pricing + summary ---------------- */
function toPricingLines() {
  return state.lines.map(l => ({
    id: l.id,
    material: l.material,
    thickness: l.thickness,
    qty: l.qty,
    manual: l.status !== 'ready',
    geometry: l.status === 'ready' && l.analysis ? {
      cutLengthMm: l.analysis.cutLengthMm, pierces: l.analysis.pierces,
      bboxW: l.analysis.bbox.width, bboxH: l.analysis.bbox.height, netAreaMm2: l.analysis.netAreaMm2,
    } : null,
  }));
}

function update() {
  state.result = priceOrder({ lines: toPricingLines(), supply: state.supply, deburring: state.deburring, urgent: state.urgent });
  for (const l of state.lines) updateRow(l);
  renderSummary();
  renderBendNote();
  const has = state.lines.length > 0;
  $('#bom').hidden = !has;
  $('#dropzone').classList.toggle('compact', has);
  $('#bomCount').textContent = has ? (state.lines.length === 1 ? t('bom.line1') : `${nr(state.lines.length)} ${t('bom.lines')}`) : '';
  $('#toStep2').disabled = !has || state.lines.some(l => l.status === 'analyzing');
}

function renderSummary() {
  const r = state.result;
  const dl = $('#sumLines');
  dl.replaceChildren();
  $('#demoBadge').hidden = !(r?.demoTariffs);
  const row = (label, value, cls) => { dl.append(el('dt', { class: cls, text: label }), el('dd', { class: cls, text: value })); };
  if (!r || r.pricedCount === 0) {
    dl.append(el('dd', { class: 'empty', text: state.lines.length ? t('sum.manual_only') : t('sum.empty') }));
    $('#sumNet').textContent = '—'; $('#sumVat').textContent = '—'; $('#sumGross').textContent = '—';
    $('#sumVatLabel').textContent = `${t('sum.vat')} ${Math.round(PRICING.vatRate * 100)}%`;
    $('#sumMetrics').replaceChildren();
    $('#sumNote').hidden = false;
    $('#summary').querySelector('.sum-partial')?.remove();
    return;
  }
  const multi = r.breakdown.material > 0 || r.breakdown.deburring > 0;
  row(multi ? t('sum.parts') : t('sum.parts_cut'), money(r.breakdown.parts));
  if (multi) {
    row(t('sum.cutting'), money(r.breakdown.cutting), 'sub');
    if (r.breakdown.material > 0) row(t('sum.material'), money(r.breakdown.material), 'sub');
    if (r.breakdown.deburring > 0) row(t('sum.deburring'), money(r.breakdown.deburring), 'sub');
  }
  row(`${t('sum.programming')} (${r.pricedCount} × ${money(PRICING.programmingFeePerPart)})`, money(r.fees.programming));
  row(`${t('sum.setup')} (${r.setups})`, money(r.fees.setup));
  if (r.fees.customerMaterial) row(t('sum.customerMaterial'), money(r.fees.customerMaterial));
  if (r.fees.urgent) row(`${t('sum.urgent')} (+${Math.round(PRICING.urgentSurcharge * 100)}%)`, money(r.fees.urgent));
  if (r.fees.minimumTopUp) row(t('sum.minimum'), money(r.fees.minimumTopUp));
  $('#sumNet').textContent = money(r.totals.net);
  $('#sumVatLabel').textContent = `${t('sum.vat')} ${Math.round(r.totals.vatRate * 100)}%`;
  $('#sumVat').textContent = money(r.totals.vat);
  $('#sumGross').textContent = money(r.totals.gross);

  const m = $('#sumMetrics');
  m.replaceChildren(
    el('li', {}, el('b', { text: duration(r.metrics.machineMin) }), el('span', { text: t('m.time') })),
    el('li', {}, el('b', { text: `${num(r.metrics.cutM, 1)} m` }), el('span', { text: t('m.cut') })),
    el('li', {}, el('b', { text: num(r.metrics.pierces) }), el('span', { text: t('m.pierces') })),
    el('li', {}, el('b', { text: `${num(r.metrics.weightKg, 1)} kg` }), el('span', { text: t('m.weight') })),
  );
  let partial = $('#summary .sum-partial');
  if (r.manualCount) {
    if (!partial) { partial = el('p', { class: 'sum-partial' }); m.after(partial); }
    partial.textContent = r.manualCount === 1 ? t('sum.partial1') : `${nr(r.manualCount)} ${t('sum.partial')}`;
  } else partial?.remove();
}

/** Summary note for lines with press brake bending (not part of the automatic estimate). */
function renderBendNote() {
  const n = state.lines.filter(l => l.bending).length;
  let note = $('#summary .sum-bend');
  if (!n) { note?.remove(); return; }
  if (!note) { note = el('p', { class: 'sum-bend' }); $('#sumNote').before(note); }
  note.textContent = `${n === 1 ? t('sum.bend1') : `${nr(n)} ${t('sum.bend')}`} ${t('sum.bend_hint')}`;
}

/* ---------------- CSV export ---------------- */
function exportCsv() {
  const ro = getLang() === 'ro';
  const sep = ro ? ';' : ',';
  const n = (v, d = 2) => (v === null || v === undefined || Number.isNaN(v) ? '' : (ro ? Number(v).toFixed(d).replace('.', ',') : Number(v).toFixed(d)));
  const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const head = ['csv.part', 'csv.file', 'csv.material', 'csv.grade', 'csv.thickness', 'csv.qty', 'csv.bend', 'csv.w', 'csv.h', 'csv.cut', 'csv.pierces', 'csv.weight', 'csv.unit', 'csv.total', 'csv.status'].map(k => q(t(k)));
  const rows = state.lines.map(l => {
    const r = state.result?.lines.find(x => x.id === l.id);
    const a = l.analysis && l.analysis.cutLengthMm > 0 ? l.analysis : null;
    return [q(l.name), q(l.fileName), q(t(`mat.${l.material}`)), q(l.grade), n(l.thickness, 1), l.qty,
      l.bending ? q(`${t('csv.yes')}${l.bends ? ` (${l.bends})` : ''}`) : '',
      a ? n(a.bbox.width, 1) : '', a ? n(a.bbox.height, 1) : '', a ? n(a.cutLengthMm / 1000, 3) : '', a ? a.pierces : '',
      r?.status === 'priced' ? n(r.partWeightKg, 3) : '', r?.status === 'priced' ? n(r.unitPrice) : '', r?.status === 'priced' ? n(r.lineTotal) : '',
      q(r?.status === 'priced' ? 'OK' : `${t('st.manual')}${r?.reason ? ' — ' + t(`reason.${r.reason}`) : ''}`)].join(sep);
  });
  const blob = new Blob(['﻿' + [head.join(sep), ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = el('a', { href: URL.createObjectURL(blob), download: `promix-lc-bom-${new Date().toISOString().slice(0, 10)}.csv` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------------- steps + order form ---------------- */
function setStep(n) {
  state.step = n;
  $('#step1').hidden = n !== 1;
  $('#orderForm').hidden = n !== 2;
  $('#orderDone').hidden = n !== 3;
  document.querySelectorAll('#steps li').forEach(li => {
    const s = Number(li.dataset.step);
    li.classList.toggle('active', s === n);
    li.classList.toggle('done', s < n);
  });
  $('#toStep2').hidden = n !== 1;
  const top = $('#configurator').getBoundingClientRect().top + scrollY - 70;
  if (Math.abs(scrollY - top) > 200) scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

const COUNTRIES = ['RO', 'MD', 'HU', 'BG', 'RS', 'UA', 'AT', 'DE', 'IT', 'FR', 'ES', 'NL', 'BE', 'PL', 'CZ', 'SK', 'SI', 'HR', 'GR', 'PT', 'SE', 'DK', 'FI', 'IE', 'LU', 'LT', 'LV', 'EE', 'CY', 'MT', 'CH', 'NO', 'GB', 'TR'];
function fillCountries() {
  const sel = $('#country');
  const cur = sel.value || 'Romania';
  let dn, dnEn;
  try { dn = new Intl.DisplayNames([getLang()], { type: 'region' }); dnEn = new Intl.DisplayNames(['en'], { type: 'region' }); } catch { /* old browser */ }
  sel.replaceChildren(...COUNTRIES.map(c => el('option', { value: dnEn ? dnEn.of(c) : c, text: dn ? dn.of(c) : c })), el('option', { value: 'Other', text: t('country.other') }));
  sel.value = cur;
  if (!sel.value) sel.value = 'Romania';
}

function clearErrors(form) {
  form.querySelectorAll('[aria-invalid]').forEach(n => n.removeAttribute('aria-invalid'));
  form.querySelectorAll('.err').forEach(n => n.remove());
  $('#formError').hidden = true;
}
function fieldError(form, name, code) {
  const input = form.elements[name];
  if (!input) return;
  input.setAttribute('aria-invalid', 'true');
  const label = input.closest('.field, .check');
  if (label && !label.querySelector('.err')) label.append(el('span', { class: 'err', text: t(`err.${code}`) }));
}

function validateClient(form) {
  const errors = {};
  const v = (n) => (form.elements[n]?.value || '').trim();
  for (const n of ['company', 'contact', 'email', 'phone', 'country']) if (!v(n)) errors[n] = 'required';
  if (v('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) errors.email = 'invalid';
  if (v('phone') && !/^[+()0-9 .\-/]{6,25}$/.test(v('phone'))) errors.phone = 'invalid';
  if (!form.elements.consent.checked) errors.consent = 'required';
  return errors;
}

function submitOrder(e) {
  e.preventDefault();
  if (state.submitting) return;
  const form = $('#orderForm');
  clearErrors(form);
  const errors = validateClient(form);
  if (state.lines.length === 0 && !(form.elements.project.value || '').trim()) errors.project = 'required';
  if (Object.keys(errors).length) {
    for (const [k, c] of Object.entries(errors)) fieldError(form, k, c);
    showFormError(state.lines.length === 0 && errors.project ? t('err.need_something') : t('err.form'));
    form.querySelector('[aria-invalid="true"]')?.focus();
    return;
  }

  const fd = new FormData(form);
  fd.set('supply', state.supply);
  fd.set('deburring', state.deburring ? '1' : '0');
  fd.set('urgent', state.urgent ? '1' : '0');
  fd.set('lang', getLang());
  for (const l of state.lines) fd.append('files[]', l.file, l.fileName); // [] so PHP hosting gets every file too
  fd.set('bom', JSON.stringify(state.lines.map(l => ({
    id: l.id, name: l.name, file: l.fileName, material: l.material, grade: l.grade, thickness: l.thickness, qty: l.qty, units: l.units || null,
    bending: l.bending, bends: l.bending ? l.bends : null,
  }))));
  if (state.result) fd.set('client_estimate', JSON.stringify({ net: state.result.totals.net, status: state.result.status }));

  const btn = $('#submitOrder');
  const label = btn.querySelector('span');
  const prev = label.textContent;
  state.submitting = true; btn.disabled = true; label.textContent = t('sending');
  const bar = $('#uploadProgress'); bar.hidden = false; bar.firstElementChild.style.width = '0%';

  const xhr = new XMLHttpRequest();
  xhr.open('POST', '/api/order');
  xhr.setRequestHeader('Accept', 'application/json');
  xhr.upload.onprogress = (ev) => { if (ev.lengthComputable) bar.firstElementChild.style.width = `${Math.round((ev.loaded / ev.total) * 100)}%`; };
  const done = () => { state.submitting = false; btn.disabled = false; label.textContent = prev; bar.hidden = true; };
  xhr.onerror = () => { done(); showFormError(t('err.network')); };
  xhr.onload = () => {
    done();
    let body = null;
    try { body = JSON.parse(xhr.responseText); } catch { /* not json */ }
    if (xhr.status === 200 && body?.ok) {
      $('#doneNumber').textContent = body.requestNumber;
      setStep(3);
      $('#orderDone').focus({ preventScroll: true });
      return;
    }
    if (xhr.status === 429) return showFormError(t('err.rate_limited'));
    if (xhr.status === 400 && body?.error === 'validation') {
      for (const [k, c] of Object.entries(body.fields || {})) fieldError(form, k, c);
      const fe = (body.files || []).map(f => `${f.name}: ${t(`err.${f.code}`)}`);
      return showFormError(fe.length ? `${t('err.files')} ${fe.join(' · ')}` : t('err.form'));
    }
    if (xhr.status === 413) return showFormError(t('err.too_large'));
    showFormError(t('err.server'));
  };
  xhr.send(fd);
}
function showFormError(msg) { const b = $('#formError'); b.textContent = msg; b.hidden = false; }

function resetAll() {
  state.lines = [];
  rowRefs.forEach(r => r.li.remove());
  rowRefs.clear();
  $('#orderForm').reset();
  fillCountries();
  update();
  setStep(1);
}

/* ---------------- options bar ---------------- */
function fillDefaults() {
  const ms = $('#defMaterial');
  ms.replaceChildren(...materialOptions().filter(isChart).map(m => el('option', { value: m, text: t(`mat.${m}`) })));
  ms.value = state.defMaterial;
  const ts = $('#defThickness');
  ts.replaceChildren(...thicknessesFor(state.defMaterial).map(v => el('option', { value: v, text: `${num(v, v % 1 ? 1 : 0)} mm` })));
  if (!thicknessesFor(state.defMaterial).includes(state.defThickness)) state.defThickness = thicknessesFor(state.defMaterial)[0];
  ts.value = String(state.defThickness);
}

/* ---------------- init ---------------- */
export function initConfigurator() {
  const dz = $('#dropzone');
  const input = $('#fileInput');
  input.setAttribute('accept', ACCEPT.join(','));
  $('#dzLimits').textContent = `max ${SITE.upload.maxFiles} × ${SITE.upload.maxFileMb} MB${MAX_TOTAL ? ` · ${t('dz.total')} ${SITE.upload.maxTotalMb} MB` : ''}`;

  fillDefaults();
  fillCountries();
  const dd = $('#deliveryDate');
  dd.min = new Date().toISOString().slice(0, 10);

  const pick = () => input.click();
  dz.addEventListener('click', (e) => { if (!e.target.closest('button')) pick(); });
  dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  input.addEventListener('change', () => { if (input.files?.length) addFiles(input.files); input.value = ''; });
  ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('drag'); }));
  dz.addEventListener('drop', (e) => { if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files); });
  // allow dropping anywhere in the configurator
  const cfg = $('#configurator');
  cfg.addEventListener('dragover', (e) => e.preventDefault());
  cfg.addEventListener('drop', (e) => { if (!dz.contains(e.target)) { e.preventDefault(); if (state.step === 1 && e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files); } });

  $('#addMore').addEventListener('click', pick);
  $('#exportCsv').addEventListener('click', exportCsv);
  $('#doneCsv').addEventListener('click', exportCsv);
  $('#loadSample').addEventListener('click', async () => {
    const files = [];
    for (const name of ['flansa-DN100_10mm.dxf', 'suport-S235_6mm.dxf']) {
      const res = await fetch(`/samples/${name}`);
      if (res.ok) files.push(new File([await res.blob()], name, { type: 'application/dxf' }));
    }
    addFiles(files);
  });

  $('#defMaterial').addEventListener('change', (e) => { state.defMaterial = e.target.value; fillDefaults(); });
  $('#defThickness').addEventListener('change', (e) => { state.defThickness = Number(e.target.value); });
  document.querySelectorAll('input[name="supply"]').forEach(r => r.addEventListener('change', () => { state.supply = r.value; update(); }));
  $('#optDeburr').addEventListener('change', (e) => { state.deburring = e.target.checked; update(); });
  $('#optUrgent').addEventListener('change', (e) => { state.urgent = e.target.checked; update(); });
  document.querySelectorAll('[data-cur]').forEach(b => b.addEventListener('click', () => {
    state.currency = b.dataset.cur;
    document.querySelectorAll('[data-cur]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    update();
  }));

  $('#toStep2').addEventListener('click', () => setStep(2));
  $('#noFiles').addEventListener('click', () => setStep(2));
  $('#backToBom').addEventListener('click', () => setStep(1));
  $('#newOrder').addEventListener('click', resetAll);
  $('#orderForm').addEventListener('submit', submitOrder);
  $('#orderForm').addEventListener('input', (e) => {
    const f = e.target.closest('.field, .check');
    if (!f) return;
    e.target.removeAttribute('aria-invalid');
    f.querySelector('.err')?.remove();
  });

  onLangChange(() => {
    fillDefaults();
    fillCountries();
    for (const l of state.lines) renderRow(l);
    update();
  });
  update();
}

// exposed for tests / debugging
export const _state = state;
export { guessFromName, lookupParams };
