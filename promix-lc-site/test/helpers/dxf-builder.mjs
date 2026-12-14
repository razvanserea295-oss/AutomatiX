// Tiny ASCII DXF writer used by the tests (and to regenerate fixtures).
// Each entity helper returns a function that receives `p(code, value)`.

export function dxfDoc({ insunits, layers, blocks, entities = [] } = {}) {
  const out = [];
  const p = (c, v) => out.push(String(c), String(v));
  if (insunits !== undefined) {
    p(0, 'SECTION'); p(2, 'HEADER');
    p(9, '$ACADVER'); p(1, 'AC1015');
    p(9, '$INSUNITS'); p(70, insunits);
    p(0, 'ENDSEC');
  }
  if (layers) {
    p(0, 'SECTION'); p(2, 'TABLES');
    p(0, 'TABLE'); p(2, 'LAYER'); p(70, layers.length);
    for (const l of layers) { p(0, 'LAYER'); p(2, l.name); p(70, l.flags || 0); p(62, l.color ?? 7); p(6, 'CONTINUOUS'); }
    p(0, 'ENDTAB');
    p(0, 'ENDSEC');
  }
  if (blocks) {
    p(0, 'SECTION'); p(2, 'BLOCKS');
    for (const b of blocks) {
      p(0, 'BLOCK'); p(8, '0'); p(2, b.name); p(70, 0);
      p(10, b.base?.[0] ?? 0); p(20, b.base?.[1] ?? 0); p(30, 0); p(3, b.name);
      for (const e of b.entities) e(p);
      p(0, 'ENDBLK'); p(8, '0');
    }
    p(0, 'ENDSEC');
  }
  p(0, 'SECTION'); p(2, 'ENTITIES');
  for (const e of entities) e(p);
  p(0, 'ENDSEC');
  p(0, 'EOF');
  return out.join('\n') + '\n';
}

const extr = (p, z) => { if (z !== undefined) { p(210, 0); p(220, 0); p(230, z); } };

export const LINE = (x1, y1, x2, y2, layer = '0') => (p) => {
  p(0, 'LINE'); p(8, layer); p(10, x1); p(20, y1); p(30, 0); p(11, x2); p(21, y2); p(31, 0);
};
export const CIRCLE = (cx, cy, r, { layer = '0', z } = {}) => (p) => {
  p(0, 'CIRCLE'); p(8, layer); p(10, cx); p(20, cy); p(30, 0); p(40, r); extr(p, z);
};
export const ARC = (cx, cy, r, a0, a1, { layer = '0', z } = {}) => (p) => {
  p(0, 'ARC'); p(8, layer); p(10, cx); p(20, cy); p(30, 0); p(40, r); extr(p, z); p(50, a0); p(51, a1);
};
// verts: [x, y, bulge?]
export const LWPOLY = (verts, closed = false, { layer = '0', z } = {}) => (p) => {
  p(0, 'LWPOLYLINE'); p(8, layer); p(90, verts.length); p(70, closed ? 1 : 0);
  for (const [x, y, b] of verts) { p(10, x); p(20, y); if (b) p(42, b); }
  extr(p, z);
};
export const POLY = (verts, closed = false, { layer = '0', flags = 0 } = {}) => (p) => {
  p(0, 'POLYLINE'); p(8, layer); p(66, 1); p(10, 0); p(20, 0); p(30, 0); p(70, (closed ? 1 : 0) | flags);
  for (const [x, y, b] of verts) { p(0, 'VERTEX'); p(8, layer); p(10, x); p(20, y); p(30, 0); if (b) p(42, b); }
  p(0, 'SEQEND'); p(8, layer);
};
export const ELLIPSE = (cx, cy, mx, my, ratio, t0 = 0, t1 = Math.PI * 2, { layer = '0', z } = {}) => (p) => {
  p(0, 'ELLIPSE'); p(8, layer); p(10, cx); p(20, cy); p(30, 0); p(11, mx); p(21, my); p(31, 0);
  extr(p, z); p(40, ratio); p(41, t0); p(42, t1);
};
export const SPLINE = ({ degree, knots = [], ctrl = [], weights = [], fit = [], flags = 8, layer = '0' }) => (p) => {
  p(0, 'SPLINE'); p(8, layer); p(70, flags); p(71, degree); p(72, knots.length); p(73, ctrl.length); p(74, fit.length);
  for (const k of knots) p(40, k);
  for (const w of weights) p(41, w);
  for (const [x, y] of ctrl) { p(10, x); p(20, y); p(30, 0); }
  for (const [x, y] of fit) { p(11, x); p(21, y); p(31, 0); }
};
export const INSERT = (name, x, y, { sx, sy, rot, layer = '0', z } = {}) => (p) => {
  p(0, 'INSERT'); p(8, layer); p(2, name); p(10, x); p(20, y); p(30, 0);
  if (sx !== undefined) p(41, sx);
  if (sy !== undefined) p(42, sy);
  if (rot !== undefined) p(50, rot);
  extr(p, z);
};
export const TEXT = (x, y, s, layer = '0') => (p) => {
  p(0, 'TEXT'); p(8, layer); p(10, x); p(20, y); p(30, 0); p(40, 5); p(1, s);
};
export const DIMENSION = (layer = '0') => (p) => {
  p(0, 'DIMENSION'); p(8, layer); p(2, '*D1'); p(10, 0); p(20, 0); p(30, 0); p(70, 0);
};
export const RAW = (type, pairs = []) => (p) => { p(0, type); for (const [c, v] of pairs) p(c, v); };

// Rectangle as an LWPOLYLINE.
export const RECT = (x, y, w, h, opts) => LWPOLY([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, opts);
