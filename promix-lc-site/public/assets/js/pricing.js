/**
 * Promix LC — instant estimate engine (pure functions, no DOM).
 * Runs in the browser for the live price and again on the server, which
 * re-computes every submitted order from the uploaded DXF files.
 *
 * Model (all tariffs from pricing-config.js, all process data from cut-params.js):
 *
 *   speed v            = chart speed range → min (or midpoint), m/min   [no extrapolation]
 *   beam time / part   = cut length (m) / v
 *   pierce time / part = contours × pierce seconds (material, thickness)
 *   motion / part      = beam time × motionAllowance + contours × rapidSecondsPerContour
 *   machine cost       = (beam + pierce + motion) × qty × machineRatePerHour
 *   gas cost           = (beam + pierce) × qty × chart Nm³/h × gas price/Nm³   (O2 ≠ N2)
 *   handling           = sheets needed × sheetChangeMinutes × rate, shared by area
 *   material (Promix)  = bbox area × (1 + scrap) × thickness × density × price/kg
 *   deburring (opt.)   = cut length (m) × deburringPerMeter
 *   per order          = programming per part + one setup per material/thickness
 *                        (+ customer-material handling) (+ urgent %) → min. order top-up → VAT
 *
 * A line is priced only when its geometry was analysed AND its exact material +
 * thickness exist in the chart. Everything else is flagged for manual review.
 */
import { lookupParams } from './cut-params.js';
import { PRICING } from './pricing-config.js';

export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export const LINE_REASONS = Object.freeze([
  'manual_file', 'no_geometry', 'material_not_validated', 'thickness_not_in_chart', 'too_large', 'invalid_qty',
]);

function chartSpeed(params, cfg) {
  const [lo, hi] = params.speed;
  return cfg.speedBasis === 'mid' ? (lo + hi) / 2 : lo;
}

function fitsMachine(w, h, cfg) {
  const { width: W, height: H } = cfg.maxPartMm;
  return (w <= W && h <= H) || (w <= H && h <= W);
}

/**
 * Per-part technical metrics for one BOM line (no money yet).
 * Returns { ok: true, ... } or { ok: false, reason }.
 */
export function lineMetrics(line, cfg = PRICING) {
  const qty = Number(line.qty);
  if (!Number.isInteger(qty) || qty < cfg.quantity.min || qty > cfg.quantity.max) return { ok: false, reason: 'invalid_qty' };
  if (line.manual) return { ok: false, reason: 'manual_file' };
  const g = line.geometry;
  if (!g || !(g.cutLengthMm > 0)) return { ok: false, reason: 'no_geometry' };
  if (!cfg.materials[line.material]) return { ok: false, reason: 'material_not_validated' };
  const params = lookupParams(line.material, line.thickness);
  if (!params) return { ok: false, reason: 'thickness_not_in_chart' };
  if (!fitsMachine(g.bboxW, g.bboxH, cfg)) return { ok: false, reason: 'too_large' };
  const pierceSec = cfg.pierceSeconds[line.material]?.[params.thickness];
  if (!(pierceSec >= 0)) return { ok: false, reason: 'thickness_not_in_chart' };

  const speed = chartSpeed(params, cfg);                       // m/min
  const cutM = g.cutLengthMm / 1000;
  const contours = Math.max(1, Math.round(g.pierces || 0));
  const beamMin = cutM / speed;
  const pierceMin = (contours * pierceSec) / 60;
  const motionMin = beamMin * cfg.motionAllowance + (contours * cfg.rapidSecondsPerContour) / 60;
  const mat = cfg.materials[line.material];
  const bboxM2 = (g.bboxW * g.bboxH) / 1e6;
  const chargeableM2 = bboxM2 * (1 + cfg.scrapAllowance);
  // 1 m² × 1 mm = 1 dm³  →  kg = m² × mm × kg/dm³
  const netM2 = g.netAreaMm2 > 0 ? g.netAreaMm2 / 1e6 : bboxM2;
  return {
    ok: true,
    qty,
    params,
    speedMpm: speed,
    gas: params.gas,
    gasNm3h: params.gasNm3h,
    cutM,
    contours,
    timePerPartMin: { beam: beamMin, pierce: pierceMin, motion: motionMin, total: beamMin + pierceMin + motionMin },
    chargeableM2PerPart: chargeableM2,
    partWeightKg: netM2 * params.thickness * mat.density,
    chargeableKgPerPart: chargeableM2 * params.thickness * mat.density,
  };
}

/**
 * Price a whole order.
 * order = { lines: [{ id, name, material, thickness, qty, geometry, manual }], supply: 'client'|'promix', deburring: bool, urgent: bool }
 */
export function priceOrder(order, cfg = PRICING) {
  const supply = order.supply === 'promix' ? 'promix' : 'client';
  const rate = cfg.machineRatePerHour;
  const lines = (order.lines || []).map(l => ({ line: l, m: lineMetrics(l, cfg) }));

  // Sheet changes per material + thickness group, shared by chargeable area.
  const groups = new Map();
  for (const { line, m } of lines) {
    if (!m.ok) continue;
    const key = `${line.material}|${m.params.thickness}`;
    const g = groups.get(key) || { area: 0 };
    g.area += m.chargeableM2PerPart * m.qty;
    groups.set(key, g);
  }
  const sheetM2 = (cfg.standardSheetMm.width * cfg.standardSheetMm.height) / 1e6;
  for (const g of groups.values()) {
    g.sheets = Math.max(1, Math.ceil(g.area / sheetM2 - 1e-9));
    g.handlingMin = g.sheets * cfg.sheetChangeMinutes;
  }

  const out = [];
  let partsSubtotal = 0, cuttingTotal = 0, materialTotal = 0, deburringTotal = 0;
  let machineMinTotal = 0, cutMTotal = 0, piercesTotal = 0, weightTotal = 0;
  let pricedCount = 0, manualCount = 0;

  for (const { line, m } of lines) {
    if (!m.ok) {
      manualCount++;
      out.push({ id: line.id, status: 'manual', reason: m.reason });
      continue;
    }
    pricedCount++;
    const g = groups.get(`${line.material}|${m.params.thickness}`);
    const share = g.area > 0 ? (m.chargeableM2PerPart * m.qty) / g.area : 0;
    const handlingMinLine = g.handlingMin * share;

    const machinePerPart = (m.timePerPartMin.total / 60) * rate;
    const gasPerPart = ((m.timePerPartMin.beam + m.timePerPartMin.pierce) / 60) * m.gasNm3h * cfg.gasPricePerNm3[m.gas];
    const handlingPerPart = ((handlingMinLine / 60) * rate) / m.qty;
    const cuttingPerPart = machinePerPart + gasPerPart + handlingPerPart;
    const materialPerPart = supply === 'promix' ? m.chargeableKgPerPart * cfg.materials[line.material].pricePerKg : 0;
    const deburrPerPart = order.deburring ? m.cutM * cfg.deburringPerMeter : 0;

    const unitPrice = round2(cuttingPerPart + materialPerPart + deburrPerPart);
    const lineTotal = round2(unitPrice * m.qty);
    const machineMin = m.timePerPartMin.total * m.qty + handlingMinLine;

    partsSubtotal += lineTotal;
    cuttingTotal += cuttingPerPart * m.qty;
    materialTotal += materialPerPart * m.qty;
    deburringTotal += deburrPerPart * m.qty;
    machineMinTotal += machineMin;
    cutMTotal += m.cutM * m.qty;
    piercesTotal += m.contours * m.qty;
    weightTotal += m.partWeightKg * m.qty;

    out.push({
      id: line.id,
      status: 'priced',
      qty: m.qty,
      thickness: m.params.thickness,
      gas: m.gas,
      speedMpm: m.speedMpm,
      cutM: m.cutM,
      contours: m.contours,
      timePerPartMin: m.timePerPartMin,
      machineMin,
      partWeightKg: m.partWeightKg,
      unitPrice,
      lineTotal,
      breakdownPerPart: { cutting: cuttingPerPart, material: materialPerPart, deburring: deburrPerPart },
    });
  }

  const programming = pricedCount * cfg.programmingFeePerPart;
  const setup = groups.size * cfg.setupFeePerSetup;
  const customerMaterial = supply === 'client' && pricedCount > 0 ? cfg.customerMaterialFee : 0;
  const materialRounded = round2(materialTotal);
  const processing = partsSubtotal - materialRounded + programming + setup + customerMaterial;
  const urgent = order.urgent && pricedCount > 0 ? round2(processing * cfg.urgentSurcharge) : 0;
  let net = round2(partsSubtotal + programming + setup + customerMaterial + urgent);
  const minimumTopUp = pricedCount > 0 && manualCount === 0 && net < cfg.minimumOrderValue
    ? round2(cfg.minimumOrderValue - net) : 0;
  net = round2(net + minimumTopUp);
  const vat = round2(net * cfg.vatRate);

  return {
    status: pricedCount === 0 ? (manualCount ? 'manual' : 'empty') : manualCount ? 'partial' : 'complete',
    supply,
    lines: out,
    pricedCount,
    manualCount,
    setups: groups.size,
    sheets: [...groups.entries()].map(([k, g]) => ({ key: k, sheets: g.sheets })),
    fees: { programming: round2(programming), setup: round2(setup), customerMaterial: round2(customerMaterial), urgent, minimumTopUp },
    breakdown: { parts: round2(partsSubtotal), cutting: round2(cuttingTotal), material: materialRounded, deburring: round2(deburringTotal) },
    totals: { net, vat, gross: round2(net + vat), vatRate: cfg.vatRate, currency: cfg.currency },
    metrics: { machineMin: machineMinTotal, cutM: cutMTotal, pierces: piercesTotal, weightKg: weightTotal },
    demoTariffs: !cfg.configured,
  };
}
