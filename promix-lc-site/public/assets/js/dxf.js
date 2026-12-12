// dxf.js — dependency-free ASCII DXF reader for 2D laser-cutting geometry.
//
// Runs unchanged in the browser and in Node (pure ES module, no DOM).
// Output coordinates and lengths are in MILLIMETRES. Curves are tessellated
// finely for previews/areas, but `length` is analytic wherever possible
// (lines, arcs, circles, polyline bulges, ellipses via numeric integration).
//
// parseDxf(text, { unitOverride }) -> { units, unitToMm, primitives, skipped, warnings }

const UNIT_CODES = { 1: ['in', 25.4], 2: ['ft', 304.8], 4: ['mm', 1], 5: ['cm', 10], 6: ['m', 1000] };
const OVERRIDE_UNITS = { mm: 1, cm: 10, m: 1000, in: 25.4, ft: 304.8 };

const CHORD_TOL_MM = 0.02;               // max sagitta of a tessellation chord
const MAX_STEP_RAD = (5 * Math.PI) / 180; // never coarser than 5° per chord
const MAX_ARC_SEGMENTS = 1024;
const MAX_PRIMITIVES = 200000;
const MAX_POINTS = 2000000;
const MAX_INSERT_DEPTH = 8;
const MAX_INSERT_CELLS = 10000;
const TWO_PI = Math.PI * 2;

// Entity types that are annotation / non-cut content: ignored, only counted.
const ANNOTATION_TYPES = new Set([
  'TEXT', 'MTEXT', 'DIMENSION', 'ARC_DIMENSION', 'LARGE_RADIAL_DIMENSION', 'HATCH', 'POINT',
  'SOLID', 'TRACE', 'LEADER', 'MLEADER', 'MULTILEADER', 'ATTDEF', 'ATTRIB', 'TOLERANCE',
  'VIEWPORT', 'IMAGE', 'WIPEOUT', 'OLE2FRAME', 'OLEFRAME', 'ACAD_TABLE', 'XLINE', 'RAY',
  'SHAPE', 'PDFUNDERLAY', 'DWFUNDERLAY', 'DGNUNDERLAY', 'UNDERLAY',
]);
// Structural records that are never counted.
const STRUCTURAL = new Set(['SEQEND', 'VERTEX', 'BLOCK', 'ENDBLK']);

// ---------------------------------------------------------------------------
// Affine 2D transforms: x' = a x + c y + e ; y' = b x + d y + f
const IDENTITY = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const MIRROR_X = { a: -1, b: 0, c: 0, d: 1, e: 0, f: 0 }; // OCS with extrusion (0,0,-1)

function mul(m, n) { // m · n (n applied first)
  return {
    a: m.a * n.a + m.c * n.b,
    b: m.b * n.a + m.d * n.b,
    c: m.a * n.c + m.c * n.d,
    d: m.b * n.c + m.d * n.d,
    e: m.a * n.e + m.c * n.f + m.e,
    f: m.b * n.e + m.d * n.f + m.f,
  };
}
const translate = (x, y) => ({ a: 1, b: 0, c: 0, d: 1, e: x, f: y });
const scale = (sx, sy) => ({ a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 });
function rotate(rad) {
  const co = Math.cos(rad), si = Math.sin(rad);
  return { a: co, b: si, c: -si, d: co, e: 0, f: 0 };
}
const apply = (m, x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
const maxScale = (m) => Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));

// Uniform scale (+ rotation/mirror) keeps analytic lengths valid: returns the factor, else null.
function similarityScale(m) {
  const n1 = m.a * m.a + m.b * m.b;
  const n2 = m.c * m.c + m.d * m.d;
  const dot = m.a * m.c + m.b * m.d;
  const big = Math.max(n1, n2, 1e-300);
  if (Math.abs(n1 - n2) <= 1e-9 * big && Math.abs(dot) <= 1e-9 * big) return Math.sqrt(n1);
  return null;
}

// ---------------------------------------------------------------------------
// Tokenising

function tokenize(text, warnings) {
  const lines = text.split(/\r\n|\r|\n/);
  const pairs = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const codeStr = lines[i].trim();
    if (codeStr === '') {
      // Tolerate trailing blank lines only.
      let rest = false;
      for (let k = i; k < lines.length; k++) if (lines[k].trim() !== '') { rest = true; break; }
      if (rest) warnings.add('parse_error');
      break;
    }
    const code = Number(codeStr);
    if (!Number.isInteger(code)) { warnings.add('parse_error'); break; }
    pairs.push([code, lines[i + 1].trim()]);
  }
  return pairs;
}

// Split the pair stream into records that start at group code 0.
function groupPairs(pairs) {
  const groups = [];
  let cur = null;
  for (const p of pairs) {
    if (p[0] === 0) { cur = { type: p[1].toUpperCase(), pairs: [] }; groups.push(cur); }
    else if (cur) cur.pairs.push(p);
  }
  return groups;
}

function gStr(g, code, def = '') {
  for (const p of g.pairs) if (p[0] === code) return p[1];
  return def;
}
function gNum(g, code, def = 0) {
  for (const p of g.pairs) {
    if (p[0] === code) { const n = parseFloat(p[1]); return Number.isFinite(n) ? n : def; }
  }
  return def;
}
function gAllNum(g, code) {
  const out = [];
  for (const p of g.pairs) if (p[0] === code) { const n = parseFloat(p[1]); out.push(Number.isFinite(n) ? n : 0); }
  return out;
}
// Ordered point list from paired x/y codes (e.g. 10/20 control points).
function gPoints(g, xCode, yCode) {
  const pts = [];
  for (const p of g.pairs) {
    if (p[0] === xCode) pts.push([parseFloat(p[1]) || 0, 0]);
    else if (p[0] === yCode && pts.length) pts[pts.length - 1][1] = parseFloat(p[1]) || 0;
  }
  return pts;
}
const extrusionZ = (g) => gNum(g, 230, 1);

// Attach VERTEX records to their POLYLINE; drop the trailing SEQEND.
function assemble(groups) {
  const out = [];
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    if (g.type === 'POLYLINE') {
      g.vertices = [];
      while (i + 1 < groups.length && groups[i + 1].type === 'VERTEX') g.vertices.push(groups[++i]);
      if (i + 1 < groups.length && groups[i + 1].type === 'SEQEND') i++;
    }
    out.push(g);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Tessellation helpers (local coordinates; effScale converts local units to mm)

function arcSegmentCount(radiusMm, sweepRad) {
  let step = MAX_STEP_RAD;
  if (radiusMm > CHORD_TOL_MM) {
    const s = 2 * Math.acos(1 - CHORD_TOL_MM / radiusMm);
    if (s < step) step = s;
  }
  const n = Math.ceil(Math.abs(sweepRad) / step);
  return Math.min(MAX_ARC_SEGMENTS, Math.max(1, n));
}

// Points of an arc starting at angle a0 sweeping `sweep` (signed, radians). Includes both ends.
function arcPoints(cx, cy, r, a0, sweep, effScale) {
  const n = arcSegmentCount(r * effScale, sweep);
  const pts = new Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const t = a0 + (sweep * i) / n;
    pts[i] = [cx + r * Math.cos(t), cy + r * Math.sin(t)];
  }
  return pts;
}

// Polyline with bulges -> { pts, length } in local units. verts: [{x, y, b}]
function bulgePolyline(verts, closed, effScale) {
  const pts = [[verts[0].x, verts[0].y]];
  let length = 0;
  const n = verts.length;
  const segCount = closed ? n : n - 1;
  for (let i = 0; i < segCount; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % n];
    const chord = Math.hypot(b.x - a.x, b.y - a.y);
    if (chord < 1e-12) continue;
    if (Math.abs(a.b) < 1e-12) {
      pts.push([b.x, b.y]);
      length += chord;
      continue;
    }
    const theta = 4 * Math.atan(a.b); // signed included angle, + = CCW
    const r = chord / (2 * Math.abs(Math.sin(theta / 2)));
    length += Math.abs(theta) * r;
    // Centre: offset from chord midpoint along the left normal.
    const dx = (b.x - a.x) / chord, dy = (b.y - a.y) / chord;
    const off = (chord / 2) * (1 - a.b * a.b) / (2 * a.b);
    const cx = (a.x + b.x) / 2 - dy * off;
    const cy = (a.y + b.y) / 2 + dx * off;
    const a0 = Math.atan2(a.y - cy, a.x - cx);
    const arc = arcPoints(cx, cy, r, a0, theta, effScale);
    for (let k = 1; k < arc.length - 1; k++) pts.push(arc[k]);
    pts.push([b.x, b.y]); // land exactly on the vertex
  }
  return { pts, length };
}

function polylineLength(pts) {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return len;
}

// Ellipse arc length by composite Simpson on |P'(t)| = sqrt(a² sin² t + b² cos² t).
function ellipseArcLength(a, b, t0, sweep) {
  const n = 1024; // even
  const h = sweep / n;
  const f = (t) => Math.sqrt(a * a * Math.sin(t) ** 2 + b * b * Math.cos(t) ** 2);
  let s = f(t0) + f(t0 + sweep);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(t0 + i * h);
  return (s * h) / 3;
}

// Rational B-spline evaluation (de Boor).
function deBoor(t, degree, knots, ctrl, weights) {
  const n = ctrl.length;
  let k = degree;
  while (k < n - 1 && t >= knots[k + 1]) k++;
  const d = [];
  for (let j = 0; j <= degree; j++) {
    const idx = j + k - degree;
    const w = weights[idx];
    d.push([ctrl[idx][0] * w, ctrl[idx][1] * w, w]);
  }
  for (let r = 1; r <= degree; r++) {
    for (let j = degree; j >= r; j--) {
      const lo = knots[j + k - degree];
      const hi = knots[j + 1 + k - r];
      const alpha = hi - lo === 0 ? 0 : (t - lo) / (hi - lo);
      d[j] = [
        (1 - alpha) * d[j - 1][0] + alpha * d[j][0],
        (1 - alpha) * d[j - 1][1] + alpha * d[j][1],
        (1 - alpha) * d[j - 1][2] + alpha * d[j][2],
      ];
    }
  }
  const w = d[degree][2] || 1;
  return [d[degree][0] / w, d[degree][1] / w];
}

function splinePoints(g, effScale) {
  const degree = Math.round(gNum(g, 71, 3));
  const knots = gAllNum(g, 40);
  const ctrl = gPoints(g, 10, 20);
  const fit = gPoints(g, 11, 21);
  let weights = gAllNum(g, 41);
  if (ctrl.length >= 2 && degree >= 1 && knots.length === ctrl.length + degree + 1) {
    if (weights.length !== ctrl.length) weights = ctrl.map(() => 1);
    const lo = knots[degree], hi = knots[ctrl.length];
    if (hi > lo) {
      const ctrlLen = polylineLength(ctrl) * effScale;
      const spans = [];
      for (let k = degree; k < ctrl.length; k++) if (knots[k + 1] > knots[k]) spans.push([knots[k], knots[k + 1]]);
      const per = Math.min(128, Math.max(8, Math.ceil(ctrlLen / Math.max(spans.length, 1) / 0.5)));
      const pts = [deBoor(lo, degree, knots, ctrl, weights)];
      for (const [s0, s1] of spans) {
        for (let i = 1; i <= per; i++) pts.push(deBoor(s0 + ((s1 - s0) * i) / per, degree, knots, ctrl, weights));
      }
      return pts;
    }
  }
  if (fit.length >= 2) return fit;   // approximation: polyline through fit points
  if (ctrl.length >= 2) return ctrl; // last resort: control polygon
  return null;
}

// ---------------------------------------------------------------------------
// Main entry

export function parseDxf(text, opts = {}) {
  const warnings = new Set();
  const skipped = {};
  const primitives = [];
  let units = 'unitless';
  let unitToMm = 1;

  const override = opts && typeof opts.unitOverride === 'string' ? opts.unitOverride.toLowerCase() : null;
  const finish = () => {
    if (!primitives.length && !warnings.has('binary_dxf')) warnings.add('no_geometry');
    return { units, unitToMm, primitives, skipped, warnings: [...warnings] };
  };

  if (typeof text !== 'string') { warnings.add('parse_error'); return finish(); }
  if (text.slice(0, 64).includes('AutoCAD Binary DXF')) { warnings.add('binary_dxf'); return finish(); }

  try {
    const groups = groupPairs(tokenize(text, warnings));

    // Walk sections.
    const layers = new Map();
    const blocks = new Map();
    const entityGroups = [];
    let section = null;
    let block = null;
    let headerUnits = null;
    for (const g of groups) {
      if (g.type === 'SECTION') {
        section = gStr(g, 2).toUpperCase();
        if (section === 'HEADER') {
          for (let i = 0; i < g.pairs.length; i++) {
            if (g.pairs[i][0] === 9 && g.pairs[i][1].toUpperCase() === '$INSUNITS') {
              const v = g.pairs[i + 1];
              if (v && v[0] === 70) headerUnits = parseInt(v[1], 10);
            }
          }
        }
        continue;
      }
      if (g.type === 'ENDSEC') { section = null; block = null; continue; }
      if (g.type === 'EOF') break;
      if (section === 'TABLES' && g.type === 'LAYER') {
        const name = gStr(g, 2).toUpperCase();
        const color = gNum(g, 62, 7);
        const flags = gNum(g, 70, 0);
        layers.set(name, { off: color < 0, frozen: (flags & 1) === 1 });
      } else if (section === 'BLOCKS') {
        if (g.type === 'BLOCK') {
          block = { name: gStr(g, 2).toUpperCase(), base: [gNum(g, 10, 0), gNum(g, 20, 0)], groups: [] };
          blocks.set(block.name, block);
        } else if (g.type === 'ENDBLK') {
          block = null;
        } else if (block) {
          block.groups.push(g);
        }
      } else if (section === 'ENTITIES') {
        entityGroups.push(g);
      }
    }

    if (override && OVERRIDE_UNITS[override]) {
      units = override;
      unitToMm = OVERRIDE_UNITS[override];
    } else if (headerUnits != null && UNIT_CODES[headerUnits]) {
      [units, unitToMm] = UNIT_CODES[headerUnits];
    } else {
      warnings.add('unitless_assumed_mm');
    }

    for (const b of blocks.values()) b.entities = assemble(b.groups);

    const ctx = { primitives, skipped, warnings, layers, blocks, points: 0, aborted: false };
    emitEntities(ctx, assemble(entityGroups), scale(unitToMm, unitToMm), null, 0);

    const geometricSkips = Object.keys(skipped).some((t) => !ANNOTATION_TYPES.has(t));
    if (geometricSkips) warnings.add('unsupported_entities');
  } catch {
    warnings.add('parse_error');
  }
  return finish();
}

function layerHidden(ctx, name) {
  const up = name.toUpperCase();
  if (up === 'DEFPOINTS') return true;
  const info = ctx.layers.get(up);
  return !!(info && (info.off || info.frozen));
}

function emitEntities(ctx, entities, m, parentLayer, depth) {
  for (const g of entities) {
    if (ctx.aborted) return;
    if (STRUCTURAL.has(g.type)) continue;
    if (gNum(g, 67, 0) === 1) continue; // paper space
    if (gNum(g, 60, 0) === 1) continue; // invisible
    const own = gStr(g, 8, '0');
    const layer = own === '0' && parentLayer != null ? parentLayer : own;
    if (layerHidden(ctx, layer)) continue;
    switch (g.type) {
      case 'LINE': emitLine(ctx, g, m, layer); break;
      case 'CIRCLE': emitCircle(ctx, g, m, layer); break;
      case 'ARC': emitArc(ctx, g, m, layer); break;
      case 'LWPOLYLINE': emitLwPolyline(ctx, g, m, layer); break;
      case 'POLYLINE': emitPolyline(ctx, g, m, layer); break;
      case 'ELLIPSE': emitEllipse(ctx, g, m, layer); break;
      case 'SPLINE': emitSpline(ctx, g, m, layer); break;
      case 'INSERT': emitInsert(ctx, g, m, layer, depth); break;
      default: ctx.skipped[g.type] = (ctx.skipped[g.type] || 0) + 1;
    }
  }
}

// Transform local points with `m`, size the length, and record the primitive.
function addPrimitive(ctx, type, localPts, localLength, closed, m, layer) {
  if (ctx.aborted || localPts.length < 2) return;
  if (ctx.primitives.length >= MAX_PRIMITIVES || ctx.points + localPts.length > MAX_POINTS) {
    ctx.aborted = true;
    ctx.warnings.add('too_complex');
    return;
  }
  const pts = localPts.map((p) => apply(m, p[0], p[1]));
  const sim = similarityScale(m);
  const length = localLength != null && sim != null ? localLength * sim : polylineLength(pts);
  if (!(length > 1e-9)) return;
  if (closed) {
    const first = pts[0], last = pts[pts.length - 1];
    if (Math.hypot(last[0] - first[0], last[1] - first[1]) < 1e-9) pts[pts.length - 1] = [first[0], first[1]];
    else pts.push([first[0], first[1]]);
  }
  ctx.points += pts.length;
  ctx.primitives.push({ type, points: pts, length, closed: !!closed, layer });
}

const ocs = (g, m) => (extrusionZ(g) < 0 ? mul(m, MIRROR_X) : m);

function emitLine(ctx, g, m, layer) {
  const p1 = [gNum(g, 10), gNum(g, 20)];
  const p2 = [gNum(g, 11), gNum(g, 21)];
  addPrimitive(ctx, 'LINE', [p1, p2], Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), false, m, layer);
}

function emitCircle(ctx, g, m, layer) {
  const r = gNum(g, 40);
  if (!(r > 0)) return;
  const mo = ocs(g, m);
  const pts = arcPoints(gNum(g, 10), gNum(g, 20), r, 0, TWO_PI, maxScale(mo));
  addPrimitive(ctx, 'CIRCLE', pts, TWO_PI * r, true, mo, layer);
}

function emitArc(ctx, g, m, layer) {
  const r = gNum(g, 40);
  if (!(r > 0)) return;
  const a0 = (gNum(g, 50) * Math.PI) / 180;
  const a1 = (gNum(g, 51) * Math.PI) / 180;
  let sweep = (((a1 - a0) % TWO_PI) + TWO_PI) % TWO_PI;
  if (sweep < 1e-12) sweep = TWO_PI;
  const mo = ocs(g, m);
  const pts = arcPoints(gNum(g, 10), gNum(g, 20), r, a0, sweep, maxScale(mo));
  addPrimitive(ctx, 'ARC', pts, r * sweep, false, mo, layer);
}

function lwVertices(g) {
  const verts = [];
  for (const [code, v] of g.pairs) {
    if (code === 10) verts.push({ x: parseFloat(v) || 0, y: 0, b: 0 });
    else if (code === 20 && verts.length) verts[verts.length - 1].y = parseFloat(v) || 0;
    else if (code === 42 && verts.length) verts[verts.length - 1].b = parseFloat(v) || 0;
  }
  return verts;
}

function emitLwPolyline(ctx, g, m, layer) {
  const verts = lwVertices(g);
  if (verts.length < 2) return;
  const closed = (gNum(g, 70, 0) & 1) === 1;
  const mo = ocs(g, m);
  const { pts, length } = bulgePolyline(verts, closed, maxScale(mo));
  addPrimitive(ctx, 'LWPOLYLINE', pts, length, closed, mo, layer);
}

function emitPolyline(ctx, g, m, layer) {
  const flags = gNum(g, 70, 0);
  if (flags & (16 | 64)) { ctx.warnings.add('polyline_3d_skipped'); return; }
  const is3d = (flags & 8) === 8;
  const verts = [];
  for (const v of g.vertices || []) {
    const vf = gNum(v, 70, 0);
    if (vf & 16) continue; // spline frame control point, not on the curve
    verts.push({ x: gNum(v, 10), y: gNum(v, 20), b: is3d ? 0 : gNum(v, 42, 0) });
  }
  if (verts.length < 2) return;
  const closed = (flags & 1) === 1;
  const mo = is3d ? m : ocs(g, m); // 3D polylines are WCS, projected to XY
  const { pts, length } = bulgePolyline(verts, closed, maxScale(mo));
  addPrimitive(ctx, 'POLYLINE', pts, is3d ? null : length, closed, mo, layer);
}

function emitEllipse(ctx, g, m, layer) {
  const cx = gNum(g, 10), cy = gNum(g, 20);
  const mx = gNum(g, 11), my = gNum(g, 21);
  const ratio = gNum(g, 40, 1);
  const a = Math.hypot(mx, my);
  if (!(a > 0) || !(ratio > 0)) return;
  const b = a * ratio;
  // Minor axis = ratio · (N × major). Extrusion -Z flips its direction.
  const [nx, ny] = extrusionZ(g) < 0 ? [my * ratio, -mx * ratio] : [-my * ratio, mx * ratio];
  const t0 = gNum(g, 41, 0);
  const t1 = gNum(g, 42, TWO_PI);
  let sweep = t1 - t0;
  while (sweep <= 1e-12) sweep += TWO_PI;
  if (sweep > TWO_PI) sweep = TWO_PI;
  const full = Math.abs(sweep - TWO_PI) < 1e-9;
  const n = arcSegmentCount(a * maxScale(m), sweep);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + (sweep * i) / n;
    const co = Math.cos(t), si = Math.sin(t);
    pts.push([cx + mx * co + nx * si, cy + my * co + ny * si]);
  }
  addPrimitive(ctx, 'ELLIPSE', pts, ellipseArcLength(a, b, t0, sweep), full, m, layer);
}

function emitSpline(ctx, g, m, layer) {
  const pts = splinePoints(g, maxScale(m));
  if (!pts || pts.length < 2) return;
  const first = pts[0], last = pts[pts.length - 1];
  const closed = Math.hypot(last[0] - first[0], last[1] - first[1]) < 1e-9;
  addPrimitive(ctx, 'SPLINE', pts, null, closed, m, layer);
}

function emitInsert(ctx, g, m, layer, depth) {
  const blk = ctx.blocks.get(gStr(g, 2).toUpperCase());
  if (!blk) { ctx.warnings.add('parse_error'); return; }
  if (depth >= MAX_INSERT_DEPTH) { ctx.warnings.add('parse_error'); return; }
  const ix = gNum(g, 10), iy = gNum(g, 20);
  const sx = gNum(g, 41, 1), sy = gNum(g, 42, 1);
  const rot = (gNum(g, 50, 0) * Math.PI) / 180;
  const cols = Math.max(1, Math.round(gNum(g, 70, 1)));
  const rows = Math.max(1, Math.round(gNum(g, 71, 1)));
  const cs = gNum(g, 44, 0), rs = gNum(g, 45, 0);
  if (cols * rows > MAX_INSERT_CELLS) { ctx.aborted = true; ctx.warnings.add('too_complex'); return; }
  const local = mul(scale(sx, sy), translate(-blk.base[0], -blk.base[1]));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let mi = mul(translate(ix, iy), mul(rotate(rot), mul(translate(c * cs, r * rs), local)));
      if (extrusionZ(g) < 0) mi = mul(MIRROR_X, mi);
      emitEntities(ctx, blk.entities, mul(m, mi), layer, depth + 1);
      if (ctx.aborted) return;
    }
  }
}
