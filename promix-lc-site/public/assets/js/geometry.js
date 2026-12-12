// geometry.js — contour building and cut metrics for laser-cutting quotes.
//
// Pure ES module (browser + Node). Input: primitives from dxf.js (mm).
// analyzeGeometry -> cut length, pierces, contours with nesting depth, parts,
// holes, bounding box and net area. analyzeDxf = parseDxf + analyzeGeometry.

import { parseDxf } from './dxf.js';

const DEFAULT_TOL_MM = 0.05;

// Signed area (shoelace). Works with or without a duplicated closing point.
function signedArea(pts) {
  let s = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) s += (pts[j][0] + pts[i][0]) * (pts[j][1] - pts[i][1]);
  return -s / 2;
}

function bboxOf(pts) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) {
    if (p[0] < minX) minX = p[0];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  return { minX, minY, maxX, maxY };
}

// Even-odd ray cast.
function pointInPolygon(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Key used to spot exactly-overlapping duplicates (lines, arcs, circles).
function duplicateKey(p) {
  const q = (v) => Math.round(v * 1000);
  const a = p.points[0], b = p.points[p.points.length - 1];
  let ends = [[q(a[0]), q(a[1])], [q(b[0]), q(b[1])]];
  ends.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
  if (p.type === 'CIRCLE') ends = [];
  const bb = bboxOf(p.points);
  return [p.type, q(p.length), ends.join(';'), q(bb.minX), q(bb.minY), q(bb.maxX), q(bb.maxY)].join('|');
}

// Greedy endpoint chaining of open primitives into contours.
function chainOpen(open, tol, out) {
  const n = open.length;
  if (!n) return;
  const tol2 = tol * tol;
  const cell = tol;
  const grid = new Map();
  const cellKey = (cx, cy) => cx + ',' + cy;
  const endPoint = (i, e) => (e === 0 ? open[i].points[0] : open[i].points[open[i].points.length - 1]);

  for (let i = 0; i < n; i++) {
    for (let e = 0; e < 2; e++) {
      const p = endPoint(i, e);
      const k = cellKey(Math.floor(p[0] / cell), Math.floor(p[1] / cell));
      let list = grid.get(k);
      if (!list) grid.set(k, (list = []));
      list.push(i * 2 + e);
    }
  }

  const used = new Uint8Array(n);
  const findNext = (pt) => {
    const cx = Math.floor(pt[0] / cell), cy = Math.floor(pt[1] / cell);
    let best = -1, bestD = tol2;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const list = grid.get(cellKey(cx + dx, cy + dy));
        if (!list) continue;
        for (const ref of list) {
          if (used[ref >> 1]) continue;
          const q = endPoint(ref >> 1, ref & 1);
          const d = (q[0] - pt[0]) ** 2 + (q[1] - pt[1]) ** 2;
          if (d <= bestD) { best = ref; bestD = d; }
        }
      }
    }
    return best;
  };
  const near = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 <= tol2;

  for (let s = 0; s < n; s++) {
    if (used[s]) continue;
    used[s] = 1;
    let segs = [{ i: s, rev: false }];
    let head = endPoint(s, 0);
    let tail = endPoint(s, 1);
    let length = open[s].length;
    const closes = () => near(head, tail) && (segs.length > 1 || length > 4 * tol);

    for (let dir = 0; dir < 2 && !closes(); dir++) {
      for (;;) {
        const ref = findNext(tail);
        if (ref < 0) break;
        const i = ref >> 1;
        const rev = (ref & 1) === 1; // matched the primitive's end: walk it backwards
        used[i] = 1;
        segs.push({ i, rev });
        length += open[i].length;
        tail = endPoint(i, rev ? 0 : 1);
        if (closes()) break;
      }
      if (closes()) break;
      if (dir === 0) { // flip the chain and grow from the other end
        segs = segs.reverse().map((sg) => ({ i: sg.i, rev: !sg.rev }));
        [head, tail] = [tail, head];
      }
    }

    const pts = [];
    for (const sg of segs) {
      const src = open[sg.i].points;
      if (sg.rev) for (let k = src.length - 1 - (pts.length ? 1 : 0); k >= 0; k--) pts.push([src[k][0], src[k][1]]);
      else for (let k = pts.length ? 1 : 0; k < src.length; k++) pts.push([src[k][0], src[k][1]]);
    }
    const closed = closes();
    if (closed) pts[pts.length - 1] = [pts[0][0], pts[0][1]];
    out.push({ points: pts, closed, length, area: closed ? Math.abs(signedArea(pts)) : 0, depth: closed ? 0 : -1 });
  }
}

// Nesting depth of closed contours: number of larger closed contours that contain them.
function assignDepths(contours, tol) {
  const closed = contours.filter((c) => c.closed);
  const boxes = closed.map((c) => bboxOf(c.points));
  const order = closed.map((_, i) => i).sort((a, b) => closed[b].area - closed[a].area);
  for (let oi = 0; oi < order.length; oi++) {
    const j = order[oi];
    const c = closed[j], bj = boxes[j];
    // Sample points: midpoints of a few edges (vertices are often shared with the container).
    const m = c.points.length - 1;
    const samples = [];
    for (const idx of [0, Math.floor(m / 3), Math.floor((2 * m) / 3)]) {
      const p = c.points[idx], q = c.points[Math.min(idx + 1, m)];
      samples.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
    }
    let depth = 0;
    for (let ok = 0; ok < oi; ok++) {
      const k = order[ok];
      if (!(closed[k].area > c.area)) continue;
      const bk = boxes[k];
      if (bj.minX < bk.minX - tol || bj.maxX > bk.maxX + tol || bj.minY < bk.minY - tol || bj.maxY > bk.maxY + tol) continue;
      let votes = 0;
      for (const s of samples) if (pointInPolygon(s[0], s[1], closed[k].points)) votes++;
      if (votes * 2 > samples.length) depth++;
    }
    c.depth = depth;
  }
}

export function analyzeGeometry(primitives, opts = {}) {
  const tol = opts && opts.tolMm > 0 ? opts.tolMm : DEFAULT_TOL_MM;
  const warnings = new Set();

  // 1. Drop invalid and exactly-duplicated primitives.
  const seen = new Set();
  const prims = [];
  for (const p of Array.isArray(primitives) ? primitives : []) {
    if (!p || !Array.isArray(p.points) || p.points.length < 2 || !(p.length > 0)) continue;
    if (p.type === 'LINE' || p.type === 'CIRCLE' || p.type === 'ARC') {
      const key = duplicateKey(p);
      if (seen.has(key)) { warnings.add('duplicates_removed'); continue; }
      seen.add(key);
    }
    prims.push(p);
  }

  // 2. Contours: closed primitives stand alone, open ones are chained.
  const contours = [];
  const open = [];
  for (const p of prims) {
    if (p.closed) {
      const pts = p.points.map((q) => [q[0], q[1]]);
      // Circles: exact area from the analytic circumference (the polygon is slightly inscribed).
      // Skipped when a non-uniform block scale turned the circle into an ellipse.
      const polyArea = Math.abs(signedArea(pts));
      const circArea = (p.length * p.length) / (4 * Math.PI);
      const area = p.type === 'CIRCLE' && Math.abs(circArea - polyArea) < 0.01 * circArea ? circArea : polyArea;
      contours.push({ points: pts, closed: true, length: p.length, area, depth: 0 });
    } else {
      open.push(p);
    }
  }
  chainOpen(open, tol, contours);

  // 3. Nesting.
  assignDepths(contours, tol);

  // 4. Totals.
  let cutLengthMm = 0, closedCount = 0, openCount = 0, partCount = 0, holeCount = 0, netAreaMm2 = 0;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const c of contours) {
    cutLengthMm += c.length;
    if (c.closed) {
      closedCount++;
      if (c.depth % 2 === 0) { partCount++; netAreaMm2 += c.area; } else { holeCount++; netAreaMm2 -= c.area; }
    } else {
      openCount++;
    }
    const b = bboxOf(c.points);
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }
  if (!contours.length) { minX = minY = maxX = maxY = 0; warnings.add('no_geometry'); }
  if (openCount) warnings.add('open_contours');
  if (partCount > 1) warnings.add('multiple_parts');

  return {
    cutLengthMm,
    pierces: closedCount + openCount,
    contours,
    closedCount,
    openCount,
    partCount,
    holeCount,
    bbox: { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY },
    netAreaMm2: Math.max(0, netAreaMm2),
    warnings: [...warnings],
  };
}

// SVG path `d` fitted into a size × size box (4% padding), Y flipped, aspect preserved.
export function contoursToSvgPath(contours, bbox, size = 100) {
  if (!contours || !contours.length || !bbox) return '';
  const pad = size * 0.04;
  const avail = size - 2 * pad;
  const span = Math.max(bbox.width, bbox.height);
  const k = span > 0 ? avail / span : 1;
  const ox = pad + (avail - bbox.width * k) / 2;
  const oy = pad + (avail - bbox.height * k) / 2;
  const r = (v) => String(Math.round(v * 100) / 100);
  const minStep = size * 0.0005;
  const parts = [];
  for (const c of contours) {
    const pts = c.closed ? c.points.slice(0, -1) : c.points;
    if (!pts.length) continue;
    let lx = ox + (pts[0][0] - bbox.minX) * k;
    let ly = oy + (bbox.maxY - pts[0][1]) * k;
    let d = 'M' + r(lx) + ' ' + r(ly);
    for (let i = 1; i < pts.length; i++) {
      const x = ox + (pts[i][0] - bbox.minX) * k;
      const y = oy + (bbox.maxY - pts[i][1]) * k;
      if (i < pts.length - 1 && Math.abs(x - lx) < minStep && Math.abs(y - ly) < minStep) continue;
      d += 'L' + r(x) + ' ' + r(y);
      lx = x; ly = y;
    }
    if (c.closed) d += 'Z';
    parts.push(d);
  }
  return parts.join('');
}

export function analyzeDxf(text, opts = {}) {
  const parsed = parseDxf(text, { unitOverride: opts.unitOverride });
  const geo = analyzeGeometry(parsed.primitives, { tolMm: opts.tolMm });
  return {
    units: parsed.units,
    unitToMm: parsed.unitToMm,
    skipped: parsed.skipped,
    ...geo,
    warnings: [...new Set([...parsed.warnings, ...geo.warnings])],
  };
}
