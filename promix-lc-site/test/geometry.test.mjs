import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseDxf } from '../public/assets/js/dxf.js';
import { analyzeGeometry, analyzeDxf, contoursToSvgPath } from '../public/assets/js/geometry.js';
import { dxfDoc, LINE, CIRCLE, ARC, LWPOLY, POLY, RECT, TEXT, SPLINE } from './helpers/dxf-builder.mjs';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const near = (actual, expected, tol = 0.05, msg = '') =>
  assert.ok(Math.abs(actual - expected) <= tol, `${msg} expected ${expected} ± ${tol}, got ${actual}`);

test('100x50 plate with Ø20 hole: cut length, pierces, area, parts, bbox', () => {
  const r = analyzeDxf(fixture('rect-with-hole.dxf'));
  near(r.cutLengthMm, 362.83, 0.05);
  assert.equal(r.pierces, 2);
  assert.equal(r.closedCount, 2);
  assert.equal(r.openCount, 0);
  assert.equal(r.partCount, 1);
  assert.equal(r.holeCount, 1);
  near(r.netAreaMm2, 5000 - Math.PI * 100, 0.5);
  near(r.bbox.width, 100, 1e-6);
  near(r.bbox.height, 50, 1e-6);
  near(r.bbox.minX, 0, 1e-6);
  assert.deepEqual(r.warnings, []);
  assert.equal(r.units, 'mm');
  assert.deepEqual(r.skipped, { TEXT: 1, DIMENSION: 1 });
  assert.deepEqual(r.contours.map((c) => c.depth).sort(), [0, 1]);
});

test('rectangle from 4 LINEs in random order and direction chains into one closed contour', () => {
  const text = dxfDoc({ entities: [LINE(100, 50, 100, 0), LINE(0, 0, 100, 0), LINE(0, 50, 0, 0), LINE(0, 50, 100, 50), CIRCLE(50, 25, 10)] });
  const r = analyzeDxf(text);
  assert.equal(r.closedCount, 2);
  assert.equal(r.openCount, 0);
  assert.equal(r.pierces, 2);
  assert.equal(r.partCount, 1);
  assert.equal(r.holeCount, 1);
  near(r.cutLengthMm, 362.83, 0.05);
  near(r.netAreaMm2, 5000 - Math.PI * 100, 0.5);
  const rect = r.contours.find((c) => c.depth === 0);
  assert.deepEqual(rect.points[0], rect.points[rect.points.length - 1]);
  assert.equal(rect.points.length, 5);
});

test('gaps within tolerance still close; larger gaps leave an open contour', () => {
  const almost = analyzeDxf(dxfDoc({ entities: [LINE(0, 0, 10, 0), LINE(10.03, 0, 10, 10), LINE(10, 10, 0, 10), LINE(0, 10, 0, 0.02)] }));
  assert.equal(almost.closedCount, 1);
  assert.deepEqual(almost.warnings.filter((w) => w === 'open_contours'), []);

  const gap = analyzeDxf(dxfDoc({ entities: [LINE(0, 0, 10, 0), LINE(10, 0, 10, 10), LINE(10, 10, 0, 10), LINE(0, 10, 0, 1)] }));
  assert.equal(gap.closedCount, 0);
  assert.equal(gap.openCount, 1);
  assert.equal(gap.pierces, 1);
  assert.ok(gap.warnings.includes('open_contours'));
  near(gap.cutLengthMm, 39, 1e-9);

  // custom tolerance closes the 1 mm gap
  const loose = analyzeDxf(dxfDoc({ entities: [LINE(0, 0, 10, 0), LINE(10, 0, 10, 10), LINE(10, 10, 0, 10), LINE(0, 10, 0, 1)] }), { tolMm: 1.5 });
  assert.equal(loose.closedCount, 1);
});

test('slot from 2 LINEs + 2 ARCs', () => {
  const r = analyzeDxf(dxfDoc({
    entities: [LINE(0, 0, 40, 0), ARC(40, 6, 6, 270, 90), LINE(40, 12, 0, 12), ARC(0, 6, 6, 90, 270)],
  }));
  assert.equal(r.closedCount, 1);
  assert.equal(r.openCount, 0);
  near(r.cutLengthMm, 80 + 12 * Math.PI, 1e-6);
  near(r.netAreaMm2, 40 * 12 + Math.PI * 36, 0.5);
  near(r.bbox.width, 52, 0.01);
  near(r.bbox.height, 12, 0.01);
});

test('open contour counted as a pierce and flagged', () => {
  const r = analyzeDxf(dxfDoc({ entities: [RECT(0, 0, 50, 50), LINE(10, 10, 40, 10)] }));
  assert.equal(r.pierces, 2);
  assert.equal(r.openCount, 1);
  assert.ok(r.warnings.includes('open_contours'));
  const open = r.contours.find((c) => !c.closed);
  assert.equal(open.depth, -1);
  assert.equal(open.area, 0);
});

test('exact duplicate LINEs / CIRCLEs removed', () => {
  const r = analyzeDxf(dxfDoc({
    entities: [RECT(0, 0, 100, 50), CIRCLE(50, 25, 10), CIRCLE(50, 25, 10), LINE(0, 60, 10, 60), LINE(10, 60, 0, 60)],
  }));
  assert.ok(r.warnings.includes('duplicates_removed'));
  near(r.cutLengthMm, 300 + 20 * Math.PI + 10, 1e-6);
  assert.equal(r.pierces, 3);
  // concentric different circles are not duplicates
  const two = analyzeDxf(dxfDoc({ entities: [CIRCLE(0, 0, 10), CIRCLE(0, 0, 5)] }));
  assert.ok(!two.warnings.includes('duplicates_removed'));
  assert.equal(two.pierces, 2);
});

test('two separate rectangles = 2 parts; island inside a hole is a part', () => {
  const two = analyzeDxf(dxfDoc({ entities: [RECT(0, 0, 10, 10), RECT(20, 0, 10, 10)] }));
  assert.equal(two.partCount, 2);
  assert.equal(two.holeCount, 0);
  assert.ok(two.warnings.includes('multiple_parts'));
  near(two.netAreaMm2, 200, 1e-6);
  near(two.bbox.width, 30, 1e-6);

  const island = analyzeDxf(dxfDoc({ entities: [RECT(0, 0, 100, 100), CIRCLE(50, 50, 30), RECT(40, 40, 20, 20)] }));
  const depths = island.contours.map((c) => c.depth).sort();
  assert.deepEqual(depths, [0, 1, 2]);
  assert.equal(island.partCount, 2);
  assert.equal(island.holeCount, 1);
  near(island.netAreaMm2, 10000 - Math.PI * 900 + 400, 0.5);
});

test('hole touching the outer boundary at a vertex still nests correctly', () => {
  // triangle hole sharing the outer rectangle's corner vertex
  const r = analyzeDxf(dxfDoc({ entities: [RECT(0, 0, 100, 100), LWPOLY([[0, 0], [30, 10], [10, 30]], true)] }));
  assert.equal(r.holeCount, 1);
  assert.equal(r.partCount, 1);
});

test('bracket demo part and POLYLINE variant', () => {
  const r = analyzeDxf(fixture('bracket.dxf'));
  const R = 8;
  const outer = 2 * (160 - 2 * R) + 2 * (100 - 2 * R) + 2 * Math.PI * R;
  const holes = 4 * Math.PI * 10 + Math.PI * 30;
  const slot = 80 + 12 * Math.PI;
  near(r.cutLengthMm, outer + holes + slot, 0.01);
  assert.equal(r.pierces, 7);
  assert.equal(r.partCount, 1);
  assert.equal(r.holeCount, 6);
  near(r.bbox.width, 160, 1e-6);
  near(r.bbox.height, 100, 1e-6);
  const outerArea = 160 * 100 - (4 - Math.PI) * R * R;
  near(r.netAreaMm2, outerArea - 4 * Math.PI * 25 - Math.PI * 225 - (40 * 12 + Math.PI * 36), 1.5);

  const poly = analyzeDxf(dxfDoc({ entities: [POLY([[0, 0], [100, 0], [100, 50], [0, 50]], true), CIRCLE(50, 25, 10)] }));
  near(poly.cutLengthMm, 362.83, 0.05);
  assert.equal(poly.holeCount, 1);
});

test('blocks fixture: two inserted plates, each with a hole', () => {
  const r = analyzeDxf(fixture('blocks-insert.dxf'));
  assert.equal(r.partCount, 2);
  assert.equal(r.holeCount, 2);
  near(r.bbox.width, 100, 1e-6);
  near(r.bbox.height, 40, 1e-6);
  near(r.cutLengthMm, 2 * (120 + 8 * Math.PI), 1e-6);
  near(r.netAreaMm2, 2 * (800 - 16 * Math.PI), 0.5);
});

test('inch file scaled to mm; unitOverride passes through', () => {
  const r = analyzeDxf(fixture('inches.dxf'));
  near(r.bbox.width, 101.6, 1e-6);
  near(r.netAreaMm2, 101.6 * 50.8, 1e-3);
  const o = analyzeDxf(fixture('inches.dxf'), { unitOverride: 'mm' });
  near(o.bbox.width, 4, 1e-9);
  assert.equal(o.units, 'mm');
});

test('real-world R2018 file (ezdxf): totals and structure', () => {
  const r = analyzeDxf(fixture('ezdxf-plate-r2018.dxf'));
  const exp = JSON.parse(fixture('ezdxf-plate-r2018.expected.json'));
  near(r.cutLengthMm, exp.total, 0.05);
  assert.equal(r.pierces, 6);
  assert.equal(r.partCount, 1);
  assert.equal(r.holeCount, 5);
  near(r.bbox.width, 200, 1e-6);
  near(r.bbox.height, 120, 1e-6);
  assert.deepEqual(r.warnings, []);
});

test('no geometry / garbage: empty result with warnings, never throws', () => {
  const r = analyzeDxf('not a dxf at all');
  assert.equal(r.pierces, 0);
  assert.equal(r.cutLengthMm, 0);
  assert.ok(r.warnings.includes('no_geometry'));
  assert.equal(r.bbox.width, 0);
  const t = analyzeDxf(dxfDoc({ entities: [TEXT(0, 0, 'only text')] }));
  assert.ok(t.warnings.includes('no_geometry'));
  assert.equal(t.skipped.TEXT, 1);
  const g = analyzeGeometry(null);
  assert.equal(g.pierces, 0);
  // merged warnings are unique
  assert.equal(r.warnings.filter((w) => w === 'no_geometry').length, 1);
});

test('closed SPLINE is its own contour; analyzeGeometry accepts raw primitives', () => {
  const r = analyzeDxf(dxfDoc({ entities: [SPLINE({ degree: 1, knots: [0, 0, 1, 2, 3, 4, 4], ctrl: [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]] })] }));
  assert.equal(r.closedCount, 1);
  near(r.netAreaMm2, 100, 1e-6);

  const prims = parseDxf(fixture('rect-with-hole.dxf')).primitives;
  const g = analyzeGeometry(prims, { tolMm: 0.1 });
  assert.equal(g.pierces, 2);
});

test('contoursToSvgPath fits, flips Y and closes paths', () => {
  const r = analyzeDxf(fixture('rect-with-hole.dxf'));
  const d = contoursToSvgPath(r.contours, r.bbox, 100);
  assert.ok(d.length > 0);
  assert.equal((d.match(/Z/g) || []).length, 2);
  assert.equal((d.match(/M/g) || []).length, 2);
  const nums = d.match(/-?\d+(\.\d+)?/g).map(Number);
  assert.ok(nums.every((n) => n >= 0 && n <= 100));
  // 100x50 part: width fills 92 units (4% padding), height 46 centred → y in [27, 73]
  const ys = nums.filter((_, i) => i % 2 === 1);
  near(Math.min(...ys), 27, 0.01);
  near(Math.max(...ys), 73, 0.01);
  // first rect point (0,0) maps to bottom-left (4, 73)
  assert.ok(d.startsWith('M4 73'));
  // decimals are rounded to 2 places
  assert.ok(nums.every((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-9));

  const open = analyzeDxf(dxfDoc({ entities: [LINE(0, 0, 10, 0)] }));
  assert.ok(!contoursToSvgPath(open.contours, open.bbox).includes('Z'));
  assert.equal(contoursToSvgPath([], null), '');
});

test('performance: 5,000 entities analysed well under a second', () => {
  const entities = [RECT(0, 0, 2100, 2100)];
  for (let i = 0; i < 50; i++) {
    for (let j = 0; j < 50; j++) {
      const x = 20 + i * 40, y = 20 + j * 40;
      entities.push(CIRCLE(x + 10, y + 10, 6));
      entities.push(LINE(x, y + 25, x + 30, y + 25)); // open slit, chained/unchained
    }
  }
  const text = dxfDoc({ entities });
  const t0 = performance.now();
  const r = analyzeDxf(text);
  const ms = performance.now() - t0;
  assert.equal(r.holeCount, 2500);
  assert.equal(r.openCount, 2500);
  assert.equal(r.pierces, 5001);
  assert.ok(ms < 1000, `took ${ms.toFixed(0)} ms`);
});
