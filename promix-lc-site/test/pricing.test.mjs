import { test } from 'node:test';
import assert from 'node:assert/strict';
import { priceOrder, lineMetrics, round2 } from '../public/assets/js/pricing.js';
import { PRICING } from '../public/assets/js/pricing-config.js';
import { lookupParams, CUT_PARAMS, thicknessesFor } from '../public/assets/js/cut-params.js';

const close = (a, b, eps = 1e-6, msg) => assert.ok(Math.abs(a - b) <= eps, msg || `${a} ≉ ${b}`);
const geo = (over = {}) => ({ cutLengthMm: 1000, pierces: 2, bboxW: 200, bboxH: 100, netAreaMm2: 15000, ...over });
const line = (over = {}) => ({ id: 'L1', material: 'carbon_steel', thickness: 10, qty: 10, geometry: geo(), ...over });

test('chart transcription: row counts and spot values match the photographed charts', () => {
  assert.equal(CUT_PARAMS.carbon_steel.length, 16);
  assert.equal(CUT_PARAMS.stainless_steel.length, 17);
  assert.deepEqual(thicknessesFor('carbon_steel'), [3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 22, 25, 30, 35, 40]);
  assert.deepEqual(thicknessesFor('stainless_steel'), [1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 25, 30, 35, 40]);
  const c20 = lookupParams('carbon_steel', 20);
  assert.deepEqual(c20.speed, [1, 1.4]); assert.equal(c20.gas, 'O2'); assert.equal(c20.gasNm3h, 1.8); assert.equal(c20.nozzle, 'S1.5E');
  const s12 = lookupParams('stainless_steel', 12);
  assert.deepEqual(s12.speed, [3, 5]); assert.equal(s12.gas, 'N2'); assert.equal(s12.gasNm3h, 112); assert.equal(s12.focus, -7);
  const s30 = lookupParams('stainless_steel', 30);
  assert.equal(s30.duty, 60); assert.equal(s30.freq, 300);
  for (const t of thicknessesFor('carbon_steel')) assert.equal(lookupParams('carbon_steel', t).gas, 'O2');
  for (const t of thicknessesFor('stainless_steel')) assert.equal(lookupParams('stainless_steel', t).gas, 'N2');
  // every chart thickness has a pierce time configured
  for (const m of ['carbon_steel', 'stainless_steel']) for (const t of thicknessesFor(m)) assert.ok(PRICING.pierceSeconds[m][t] > 0, `${m} ${t}`);
});

test('no extrapolation: unlisted thicknesses and materials are never priced', () => {
  assert.equal(lookupParams('carbon_steel', 7), null);
  assert.equal(lookupParams('carbon_steel', 2), null);
  assert.equal(lookupParams('carbon_steel', 45), null);
  assert.equal(lookupParams('aluminium', 3), null);
  assert.equal(lineMetrics(line({ thickness: 7 })).reason, 'thickness_not_in_chart');
  assert.equal(lineMetrics(line({ thickness: 1 })).reason, 'thickness_not_in_chart');
  assert.equal(lineMetrics(line({ material: 'aluminium', thickness: 3 })).reason, 'material_not_validated');
});

test('carbon 10 mm, customer material — every step matches the hand calculation', () => {
  const m = lineMetrics(line());
  assert.ok(m.ok);
  close(m.speedMpm, 2);                         // chart min of 2–2.4
  close(m.timePerPartMin.beam, 0.5);            // 1 m / 2 m/min
  close(m.timePerPartMin.pierce, 2 * 1.0 / 60); // 2 contours × 1.0 s
  close(m.timePerPartMin.motion, 0.5 * 0.15 + 2 * 0.8 / 60);
  close(m.timePerPartMin.total, 0.635);

  const r = priceOrder({ lines: [line()], supply: 'client' });
  const l = r.lines[0];
  // machine 0.635/60×450 = 4.7625 ; gas (0.5+0.03333)/60 × 1.4 × 3.5 = 0.0435556 ; handling 1 sheet × 4 min = 30 RON / 10 pcs = 3
  close(l.breakdownPerPart.cutting, 4.7625 + (0.5 + 2 / 60) / 60 * 1.4 * 3.5 + 3, 1e-9);
  assert.equal(l.unitPrice, 7.81);
  assert.equal(l.lineTotal, 78.1);
  assert.equal(r.fees.programming, 30);
  assert.equal(r.fees.setup, 100);
  assert.equal(r.fees.customerMaterial, 60);
  assert.equal(r.fees.minimumTopUp, 0);
  assert.equal(r.totals.net, 268.1);
  assert.equal(r.totals.vat, round2(268.1 * 0.21));
  assert.equal(r.totals.gross, round2(268.1 + r.totals.vat));
  assert.equal(r.status, 'complete');
  close(r.metrics.cutM, 10); assert.equal(r.metrics.pierces, 20);
  close(r.metrics.machineMin, 0.635 * 10 + 4);
});

test('Promix-supplied material is priced separately from cutting (bbox + scrap × thickness × density × price/kg)', () => {
  const r = priceOrder({ lines: [line()], supply: 'promix' });
  const l = r.lines[0];
  const kg = 0.02 * 1.2 * 10 * 7.85;                 // 1.884 kg chargeable
  close(l.breakdownPerPart.material, kg * 6.5, 1e-9);
  assert.equal(l.unitPrice, round2(l.breakdownPerPart.cutting + kg * 6.5));
  assert.equal(r.fees.customerMaterial, 0);
  close(r.breakdown.material, kg * 6.5 * 10, 0.005);
  close(l.partWeightKg, 0.015 * 10 * 7.85);          // net-area weight for shipping
});

test('gas is computed per material: stainless (N2, high Nm³/h) ≠ carbon (O2)', () => {
  const g = geo({ cutLengthMm: 6000 });
  const c = lineMetrics(line({ material: 'carbon_steel', thickness: 3, geometry: g }));
  const s = lineMetrics(line({ material: 'stainless_steel', thickness: 3, geometry: g }));
  assert.equal(c.gas, 'O2'); assert.equal(s.gas, 'N2');
  assert.equal(c.gasNm3h, 1.2); assert.equal(s.gasNm3h, 20);
  const rc = priceOrder({ lines: [line({ material: 'carbon_steel', thickness: 3, geometry: g })] }).lines[0];
  const rs = priceOrder({ lines: [line({ material: 'stainless_steel', thickness: 3, geometry: g })] }).lines[0];
  // stainless gas per minute of cutting is far higher even though it cuts faster
  const gasPerMinC = 1.2 * 3.5 / 60, gasPerMinS = 20 * 2.5 / 60;
  assert.ok(gasPerMinS > 10 * gasPerMinC);
  assert.ok(rc.unitPrice > 0 && rs.unitPrice > 0);
});

test('thicker plate costs more per metre (never one price per metre)', () => {
  const perMetre = (t) => priceOrder({ lines: [line({ thickness: t, qty: 100 })] }).lines[0].breakdownPerPart.cutting;
  const p3 = perMetre(3), p20 = perMetre(20), p40 = perMetre(40);
  assert.ok(p20 > 2 * p3, `${p20} vs ${p3}`);
  assert.ok(p40 > 3 * p20, `${p40} vs ${p20}`);
});

test('setups: one per distinct material + thickness; programming per BOM line', () => {
  const r = priceOrder({ lines: [
    line({ id: 'a' }), line({ id: 'b' }), line({ id: 'c', thickness: 12 }), line({ id: 'd', material: 'stainless_steel', thickness: 10 }),
  ] });
  assert.equal(r.setups, 3);
  assert.equal(r.fees.setup, 300);
  assert.equal(r.fees.programming, 120);
});

test('sheet handling scales with chargeable area and is shared by area', () => {
  // 1000×1000 parts: 1.2 m² chargeable each, sheet 4.5 m² → 10 parts = 12 m² → 3 sheets
  const big = line({ qty: 10, geometry: geo({ bboxW: 1000, bboxH: 1000 }) });
  const r = priceOrder({ lines: [big] });
  assert.deepEqual(r.sheets, [{ key: 'carbon_steel|10', sheets: 3 }]);
  close(r.lines[0].machineMin, 0.635 * 10 + 3 * 4);
});

test('deburring and urgent surcharge (urgent never applies to material)', () => {
  const base = priceOrder({ lines: [line()], supply: 'promix' });
  const deb = priceOrder({ lines: [line()], supply: 'promix', deburring: true });
  close(deb.lines[0].breakdownPerPart.deburring, 1 * 3);
  assert.equal(deb.lines[0].unitPrice, round2(base.lines[0].breakdownPerPart.cutting + base.lines[0].breakdownPerPart.material + 3));
  const urg = priceOrder({ lines: [line()], supply: 'promix', urgent: true });
  const processing = base.breakdown.parts - base.breakdown.material + base.fees.programming + base.fees.setup;
  assert.equal(urg.fees.urgent, round2(processing * 0.25));
  assert.equal(urg.totals.net, round2(base.totals.net + urg.fees.urgent));
});

test('minimum order value tops up small orders, only when nothing needs manual review', () => {
  const tiny = line({ qty: 1, geometry: geo({ cutLengthMm: 100, bboxW: 20, bboxH: 20, netAreaMm2: 400 }) });
  const r = priceOrder({ lines: [tiny] });
  assert.equal(r.totals.net, PRICING.minimumOrderValue);
  assert.ok(r.fees.minimumTopUp > 0);
  const mixed = priceOrder({ lines: [tiny, { id: 'pdf', manual: true, material: 'carbon_steel', thickness: 3, qty: 1 }] });
  assert.equal(mixed.status, 'partial');
  assert.equal(mixed.fees.minimumTopUp, 0);
  assert.equal(mixed.lines[1].status, 'manual');
  assert.equal(mixed.lines[1].reason, 'manual_file');
});

test('validation: quantity, oversize parts, missing geometry', () => {
  assert.equal(lineMetrics(line({ qty: 0 })).reason, 'invalid_qty');
  assert.equal(lineMetrics(line({ qty: 2.5 })).reason, 'invalid_qty');
  assert.equal(lineMetrics(line({ qty: 100001 })).reason, 'invalid_qty');
  assert.equal(lineMetrics(line({ geometry: geo({ bboxW: 7000, bboxH: 100 }) })).reason, 'too_large');
  assert.ok(lineMetrics(line({ geometry: geo({ bboxW: 2400, bboxH: 5900 }) })).ok, 'rotated part fits');
  assert.equal(lineMetrics(line({ geometry: null })).reason, 'no_geometry');
  assert.equal(lineMetrics(line({ geometry: geo({ cutLengthMm: 0 }) })).reason, 'no_geometry');
  const empty = priceOrder({ lines: [] });
  assert.equal(empty.status, 'empty'); assert.equal(empty.totals.net, 0);
});

test('speedBasis "mid" uses the midpoint of the chart range', () => {
  const m = lineMetrics(line(), { ...PRICING, speedBasis: 'mid' });
  close(m.speedMpm, 2.2);
});

test('demo flag is surfaced until tariffs are configured', () => {
  assert.equal(priceOrder({ lines: [line()] }).demoTariffs, !PRICING.configured);
  assert.equal(priceOrder({ lines: [line()] }, { ...PRICING, configured: true }).demoTariffs, false);
});
