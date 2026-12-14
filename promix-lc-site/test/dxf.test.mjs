import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseDxf } from '../public/assets/js/dxf.js';
import {
  dxfDoc, LINE, CIRCLE, ARC, LWPOLY, POLY, ELLIPSE, SPLINE, INSERT, TEXT, DIMENSION, RAW, RECT,
} from './helpers/dxf-builder.mjs';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const near = (actual, expected, tol = 0.05, msg = '') =>
  assert.ok(Math.abs(actual - expected) <= tol, `${msg} expected ${expected} ± ${tol}, got ${actual}`);
const total = (r) => r.primitives.reduce((s, p) => s + p.length, 0);
const bbox = (r) => {
  const xs = r.primitives.flatMap((p) => p.points.map((q) => q[0]));
  const ys = r.primitives.flatMap((p) => p.points.map((q) => q[1]));
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
};

test('units: $INSUNITS mm, inches, unitless and override', () => {
  const mm = parseDxf(fixture('rect-with-hole.dxf'));
  assert.equal(mm.units, 'mm');
  assert.equal(mm.unitToMm, 1);
  assert.ok(!mm.warnings.includes('unitless_assumed_mm'));

  const inch = parseDxf(fixture('inches.dxf'));
  assert.equal(inch.units, 'in');
  assert.equal(inch.unitToMm, 25.4);
  near(total(inch), 12 * 25.4, 1e-6);

  const bare = parseDxf(dxfDoc({ entities: [LINE(0, 0, 10, 0)] }));
  assert.equal(bare.units, 'unitless');
  assert.equal(bare.unitToMm, 1);
  assert.ok(bare.warnings.includes('unitless_assumed_mm'));

  const forced = parseDxf(fixture('inches.dxf'), { unitOverride: 'mm' });
  assert.equal(forced.units, 'mm');
  near(total(forced), 12, 1e-9);
  const forcedCm = parseDxf(dxfDoc({ entities: [LINE(0, 0, 10, 0)] }), { unitOverride: 'cm' });
  near(total(forcedCm), 100, 1e-9);
  assert.ok(!forcedCm.warnings.includes('unitless_assumed_mm'));

  const odd = parseDxf(dxfDoc({ insunits: 3, entities: [LINE(0, 0, 1, 0)] })); // miles: unsupported
  assert.equal(odd.units, 'unitless');
});

test('LINE / CIRCLE / ARC analytic lengths', () => {
  const r = parseDxf(dxfDoc({ insunits: 4, entities: [LINE(0, 0, 30, 40), CIRCLE(0, 0, 10), ARC(0, 0, 10, 0, 90), ARC(0, 0, 10, 270, 90)] }));
  const [l, c, a1, a2] = r.primitives;
  near(l.length, 50, 1e-9);
  assert.equal(c.type, 'CIRCLE');
  assert.equal(c.closed, true);
  near(c.length, 2 * Math.PI * 10, 1e-9);
  assert.deepEqual(c.points[0], c.points[c.points.length - 1]);
  near(a1.length, (Math.PI / 2) * 10, 1e-9);
  near(a2.length, Math.PI * 10, 1e-9, 'arc crossing 0°');
  assert.equal(a1.closed, false);
  // arc endpoints land on the right spots
  near(a1.points[0][0], 10, 1e-9);
  near(a1.points[a1.points.length - 1][1], 10, 1e-9);
  // tessellation: never coarser than 5°
  assert.ok(c.points.length >= 73);
});

test('LWPOLYLINE with bulge = 1 is a semicircle; closed flag adds the closing edge', () => {
  // D shape: straight edge 0→20 then semicircle back (bulge on closing vertex)
  const r = parseDxf(dxfDoc({ entities: [LWPOLY([[0, 0, 0], [20, 0, 1]], true)] }));
  const p = r.primitives[0];
  assert.equal(p.closed, true);
  near(p.length, 20 + Math.PI * 10, 1e-9);
  // semicircle with bulge 1 from (20,0) back to (0,0), CCW around (10,0): passes through (10,10)
  near(Math.max(...p.points.map((q) => q[1])), 10, 0.02);
  near(Math.min(...p.points.map((q) => q[1])), 0, 1e-9);

  const open = parseDxf(dxfDoc({ entities: [LWPOLY([[0, 0, 1], [20, 0]], false)] })).primitives[0];
  assert.equal(open.closed, false);
  near(open.length, Math.PI * 10, 1e-9);
  near(Math.min(...open.points.map((q) => q[1])), -10, 0.02); // CCW from (0,0) to (20,0) goes below

  const neg = parseDxf(dxfDoc({ entities: [LWPOLY([[0, 0, -1], [20, 0]], false)] })).primitives[0];
  near(Math.max(...neg.points.map((q) => q[1])), 10, 0.02); // CW goes above

  const quarter = parseDxf(dxfDoc({ entities: [LWPOLY([[10, 0, Math.tan(Math.PI / 8)], [0, 10]], false)] })).primitives[0];
  near(quarter.length, (Math.PI / 2) * 10, 1e-9);
  // midpoint of the quarter arc should be on the circle of radius 10 around the origin
  const mid = quarter.points[Math.floor(quarter.points.length / 2)];
  near(Math.hypot(mid[0], mid[1]), 10, 1e-6);
});

test('POLYLINE + VERTEX (2D, bulges, closed) and 3D mesh skipped', () => {
  const r = parseDxf(dxfDoc({ entities: [POLY([[0, 0], [100, 0], [100, 50], [0, 50]], true), POLY([[0, 0, 1], [20, 0]], false)] }));
  assert.equal(r.primitives.length, 2);
  assert.equal(r.primitives[0].type, 'POLYLINE');
  assert.equal(r.primitives[0].closed, true);
  near(r.primitives[0].length, 300, 1e-9);
  near(r.primitives[1].length, Math.PI * 10, 1e-9);

  const mesh = parseDxf(dxfDoc({ entities: [POLY([[0, 0], [1, 0], [1, 1]], false, { flags: 16 })] }));
  assert.equal(mesh.primitives.length, 0);
  assert.ok(mesh.warnings.includes('polyline_3d_skipped'));
  const face = parseDxf(dxfDoc({ entities: [POLY([[0, 0], [1, 0], [1, 1]], false, { flags: 64 })] }));
  assert.ok(face.warnings.includes('polyline_3d_skipped'));
});

test('INSERT: scale 2 and rotation 90°, block base point, nested blocks', () => {
  const r = parseDxf(fixture('blocks-insert.dxf'));
  // each insert: 40x20 rectangle (120) + circle r=4
  near(total(r), 2 * (120 + 2 * Math.PI * 4), 1e-6);
  const b = bbox(r);
  near(b.minX, 0, 1e-6); near(b.maxX, 100, 1e-6);
  near(b.minY, 0, 1e-6); near(b.maxY, 40, 1e-6);
  // rotated copy: rectangle occupies x 80..100, y 0..40
  const rotRect = r.primitives.find((p) => p.type === 'LWPOLYLINE' && Math.max(...p.points.map((q) => q[0])) > 50);
  const xs = rotRect.points.map((q) => q[0]), ys = rotRect.points.map((q) => q[1]);
  near(Math.min(...xs), 80, 1e-6); near(Math.max(...ys), 40, 1e-6);

  // base point is subtracted; nested insert composes transforms
  const nested = parseDxf(dxfDoc({
    blocks: [
      { name: 'INNER', base: [5, 5], entities: [LINE(5, 5, 15, 5)] },
      { name: 'OUTER', entities: [INSERT('INNER', 0, 0, { sx: 3, sy: 3 })] },
    ],
    entities: [INSERT('OUTER', 100, 100, { rot: 180 })],
  }));
  const ln = nested.primitives[0];
  near(ln.length, 30, 1e-9);
  near(ln.points[0][0], 100, 1e-9); near(ln.points[1][0], 70, 1e-9); near(ln.points[1][1], 100, 1e-9);

  // negative X scale mirrors; length unchanged
  const mir = parseDxf(dxfDoc({ blocks: [{ name: 'B', entities: [ARC(0, 0, 10, 0, 90)] }], entities: [INSERT('B', 0, 0, { sx: -1, sy: 1 })] }));
  near(mir.primitives[0].length, Math.PI * 5, 1e-9);
  assert.ok(mir.primitives[0].points.every((q) => q[0] <= 1e-9));

  // non-uniform scale: circle becomes an ellipse, length from tessellation
  const ell = parseDxf(dxfDoc({ blocks: [{ name: 'C', entities: [CIRCLE(0, 0, 10)] }], entities: [INSERT('C', 0, 0, { sx: 2, sy: 1 })] }));
  const a = 20, bb = 10;
  const ramanujan = Math.PI * (3 * (a + bb) - Math.sqrt((3 * a + bb) * (a + 3 * bb)));
  near(ell.primitives[0].length, ramanujan, 0.1);

  // block layer "0" inherits the INSERT layer (hidden layer hides it)
  const hidden = parseDxf(dxfDoc({
    layers: [{ name: 'OFF', color: -1 }],
    blocks: [{ name: 'B', entities: [LINE(0, 0, 1, 0)] }],
    entities: [INSERT('B', 0, 0, { layer: 'OFF' })],
  }));
  assert.equal(hidden.primitives.length, 0);

  // self-referencing block does not hang
  const loop = parseDxf(dxfDoc({ blocks: [{ name: 'L', entities: [LINE(0, 0, 1, 0), INSERT('L', 1, 0)] }], entities: [INSERT('L', 0, 0)] }));
  assert.ok(loop.warnings.includes('parse_error'));
  assert.ok(loop.primitives.length > 0);
});

test('extrusion Z = -1 mirrors OCS X for CIRCLE, ARC and LWPOLYLINE; LINE untouched', () => {
  const r = parseDxf(dxfDoc({
    entities: [
      CIRCLE(50, 0, 5, { z: -1 }),
      ARC(50, 0, 10, 0, 90, { z: -1 }),
      LWPOLY([[10, 0], [20, 0]], false, { z: -1 }),
      LINE(10, 0, 20, 0),
    ],
  }));
  const [c, a, lw, ln] = r.primitives;
  const cx = (Math.min(...c.points.map((q) => q[0])) + Math.max(...c.points.map((q) => q[0]))) / 2;
  near(cx, -50, 1e-6);
  near(a.length, 5 * Math.PI, 1e-9);
  // OCS arc 0..90° around (50,0) → WCS from (-60,0) to (-50,10)
  near(a.points[0][0], -60, 1e-9);
  near(a.points[a.points.length - 1][0], -50, 1e-9);
  near(a.points[a.points.length - 1][1], 10, 1e-9);
  near(lw.points[0][0], -10, 1e-9);
  near(ln.points[0][0], 10, 1e-9);
});

test('ELLIPSE: full circumference ~ Ramanujan, partial arc, -Z extrusion flips minor axis', () => {
  const a = 50, b = 20;
  const ramanujan = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  const r = parseDxf(dxfDoc({ entities: [ELLIPSE(0, 0, a, 0, b / a)] }));
  const e = r.primitives[0];
  assert.equal(e.closed, true);
  near(e.length, ramanujan, 0.01);

  const half = parseDxf(dxfDoc({ entities: [ELLIPSE(0, 0, a, 0, b / a, 0, Math.PI)] })).primitives[0];
  assert.equal(half.closed, false);
  near(half.length, ramanujan / 2, 0.01);
  near(Math.max(...half.points.map((q) => q[1])), b, 1e-6); // upper half for +Z

  const flipped = parseDxf(dxfDoc({ entities: [ELLIPSE(0, 0, a, 0, b / a, 0, Math.PI, { z: -1 })] })).primitives[0];
  near(Math.min(...flipped.points.map((q) => q[1])), -b, 1e-6); // lower half for -Z

  // rotated major axis
  const rot = parseDxf(dxfDoc({ entities: [ELLIPSE(10, 10, 0, a, b / a)] })).primitives[0];
  near(rot.length, ramanujan, 0.01);
  near(Math.max(...rot.points.map((q) => q[1])), 10 + a, 1e-6);
});

test('SPLINE: degree-1 square, clamped cubic straight line, rational quarter circle, fit points fallback', () => {
  const sq = parseDxf(dxfDoc({
    entities: [SPLINE({ degree: 1, knots: [0, 0, 1, 2, 3, 4, 4], ctrl: [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], flags: 9 })],
  })).primitives[0];
  near(sq.length, 40, 1e-6);
  assert.equal(sq.closed, true);

  const line = parseDxf(dxfDoc({
    entities: [SPLINE({ degree: 3, knots: [0, 0, 0, 0, 1, 1, 1, 1], ctrl: [[0, 0], [10, 0], [20, 0], [30, 0]] })],
  })).primitives[0];
  near(line.length, 30, 1e-6);
  assert.equal(line.closed, false);

  const R = 100, w = Math.SQRT1_2;
  const quarter = parseDxf(dxfDoc({
    entities: [SPLINE({ degree: 2, knots: [0, 0, 0, 1, 1, 1], ctrl: [[R, 0], [R, R], [0, R]], weights: [1, w, 1], flags: 12 })],
  })).primitives[0];
  near(quarter.length, (Math.PI / 2) * R, 0.05);
  for (const q of quarter.points) near(Math.hypot(q[0], q[1]), R, 1e-6);

  const fit = parseDxf(dxfDoc({ entities: [SPLINE({ degree: 3, fit: [[0, 0], [10, 0], [20, 0]] })] })).primitives[0];
  near(fit.length, 20, 1e-9);
});

test('layers: Defpoints, OFF and FROZEN layers are ignored; annotations counted in skipped', () => {
  const r = parseDxf(fixture('rect-with-hole.dxf'));
  assert.equal(r.primitives.length, 2);
  near(total(r), 300 + 20 * Math.PI, 1e-6);
  assert.deepEqual(r.skipped, { TEXT: 1, DIMENSION: 1 });
  assert.ok(!r.warnings.includes('unsupported_entities'));
  assert.ok(r.primitives.every((p) => p.layer === 'CUT'));
});

test('unsupported 3D geometry flagged; paper-space and invisible entities ignored', () => {
  const r = parseDxf(dxfDoc({
    entities: [
      RAW('3DFACE', [[8, '0'], [10, 0], [20, 0], [11, 1], [21, 0], [12, 1], [22, 1], [13, 0], [23, 1]]),
      RAW('REGION', [[8, '0']]),
      RAW('LINE', [[8, '0'], [67, 1], [10, 0], [20, 0], [11, 99], [21, 0]]),
      RAW('LINE', [[8, '0'], [60, 1], [10, 0], [20, 0], [11, 99], [21, 0]]),
      LINE(0, 0, 10, 0),
      TEXT(0, 0, 'x'),
    ],
  }));
  assert.equal(r.primitives.length, 1);
  assert.deepEqual(r.skipped, { '3DFACE': 1, REGION: 1, TEXT: 1 });
  assert.ok(r.warnings.includes('unsupported_entities'));
});

test('binary DXF, garbage, empty and non-string input never throw', () => {
  const bin = parseDxf('AutoCAD Binary DXF\r\n\x1a\x00garbage');
  assert.deepEqual(bin.primitives, []);
  assert.ok(bin.warnings.includes('binary_dxf'));

  const junk = parseDxf('hello\nworld\nthis is not a dxf');
  assert.equal(junk.primitives.length, 0);
  assert.ok(junk.warnings.includes('parse_error') || junk.warnings.includes('no_geometry'));

  const empty = parseDxf('');
  assert.ok(empty.warnings.includes('no_geometry'));
  assert.ok(parseDxf(null).warnings.includes('parse_error'));
  assert.ok(parseDxf(undefined).warnings.includes('parse_error'));

  // truncated mid-file keeps what was readable
  const full = dxfDoc({ entities: [LINE(0, 0, 10, 0), LINE(10, 0, 10, 10)] });
  const cut = full.slice(0, full.indexOf('LINE', full.indexOf('LINE') + 4) + 4);
  const partial = parseDxf(cut);
  assert.ok(partial.primitives.length >= 1);

  // insert of a missing block
  const missing = parseDxf(dxfDoc({ entities: [INSERT('NOPE', 0, 0), LINE(0, 0, 1, 0)] }));
  assert.equal(missing.primitives.length, 1);

  // non-numeric coordinates
  const bad = parseDxf(dxfDoc({ entities: [RAW('LINE', [[8, '0'], [10, 'abc'], [20, 0], [11, 5], [21, 0]])] }));
  near(total(bad), 5, 1e-9);
});

test('CRLF line endings and padded group codes', () => {
  const text = dxfDoc({ insunits: 4, entities: [CIRCLE(0, 0, 5), DIMENSION()] })
    .split('\n').map((l, i) => (i % 2 === 0 ? '  ' + l : l + '  ')).join('\r\n');
  const r = parseDxf(text);
  assert.equal(r.units, 'mm');
  near(total(r), 10 * Math.PI, 1e-9);
  assert.equal(r.skipped.DIMENSION, 1);
});

test('too_complex guard', () => {
  const entities = [];
  // 2,100 huge circles ≈ 1,025 points each > 2M points budget
  for (let i = 0; i < 2100; i++) entities.push(CIRCLE(i * 20000, 0, 9000));
  const r = parseDxf(dxfDoc({ entities }));
  assert.ok(r.warnings.includes('too_complex'));
  assert.ok(r.primitives.length < 2100);
});

test('real-world R2018 file written by ezdxf', () => {
  const r = parseDxf(fixture('ezdxf-plate-r2018.dxf'));
  const exp = JSON.parse(fixture('ezdxf-plate-r2018.expected.json'));
  assert.equal(r.units, 'mm');
  near(total(r), exp.total, 0.05);
  assert.deepEqual(r.skipped, { TEXT: 1 });
  const types = r.primitives.map((p) => p.type).sort();
  assert.deepEqual(types, ['ARC', 'ARC', 'CIRCLE', 'ELLIPSE', 'LINE', 'LINE', 'LWPOLYLINE', 'LWPOLYLINE', 'SPLINE']);
  near(r.primitives.find((p) => p.type === 'SPLINE').length, exp.spline, 0.05);
  near(r.primitives.find((p) => p.type === 'ELLIPSE').length, exp.ellipse, 0.01);
});

test('RECT helper sanity', () => {
  near(total(parseDxf(dxfDoc({ entities: [RECT(0, 0, 3, 4)] }))), 14, 1e-9);
});
