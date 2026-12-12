/**
 * Process parameter tables — HSG G6025X PRO, 12 kW (as printed on the charts
 * posted at the machine, VERSION 25.03 V2.0). Transcribed 1:1 from the photos.
 *
 * These are the MANUFACTURER'S REFERENCE parameters, not guaranteed production
 * speeds. The pricing engine only prices thicknesses that appear here — it never
 * extrapolates to unlisted materials or thicknesses.
 *
 * Edit this file (not the pricing code) when the operators validate real values.
 *   speed        [min, max] cutting speed, m/min
 *   nozzleHeight mm
 *   gas          assist gas
 *   pressure     cutting gas pressure as printed — UNIT NOT CONFIRMED (do not use in calculations)
 *   peakPower    %
 *   duty         duty cycle %
 *   freq         Hz
 *   focus        mm
 *   residence    ms
 *   gasNm3h      gas consumption, Nm³/h (to be validated against real consumption)
 *   nozzle       nozzle specification
 */

export const CHART_VERSION = '25.03 V2.0';
export const PRESSURE_UNIT_CONFIRMED = false;

const row = (thickness, speed, nozzleHeight, gas, pressure, peakPower, duty, freq, focus, residence, gasNm3h, nozzle) =>
  Object.freeze({ thickness, speed: Object.freeze(speed), nozzleHeight, gas, pressure, peakPower, duty, freq, focus, residence, gasNm3h, nozzle });

export const CUT_PARAMS = Object.freeze({
  carbon_steel: Object.freeze([
    row(3,  [3.5, 4],   0.7, 'O2', 0.6, 30,  100, 5000, 5,    0,   1.2, 'D1.0E'),
    row(4,  [3, 3.5],   0.7, 'O2', 0.6, 30,  100, 5000, 6,    0,   1.2, 'D1.0E'),
    row(5,  [2.8, 3.2], 0.7, 'O2', 0.6, 30,  100, 5000, 7,    0,   1.2, 'D1.0E'),
    row(6,  [2.6, 3],   0.7, 'O2', 0.6, 35,  100, 5000, 8,    0,   1.2, 'D1.0E'),
    row(8,  [2.4, 2.8], 0.7, 'O2', 0.6, 45,  100, 5000, 10,   0,   1.4, 'D1.2E'),
    row(10, [2, 2.4],   0.5, 'O2', 0.6, 50,  100, 5000, 11,   50,  1.4, 'D1.2E'),
    row(12, [1.9, 2.2], 0.5, 'O2', 0.6, 60,  100, 5000, 12,   50,  1.4, 'D1.2E'),
    row(14, [1.6, 2],   0.5, 'O2', 0.7, 70,  100, 5000, 13.5, 50,  1.7, 'S1.4E'),
    row(16, [1.4, 1.8], 0.5, 'O2', 0.7, 85,  100, 5000, 14,   50,  1.7, 'S1.4E'),
    row(18, [1.2, 1.6], 0.5, 'O2', 0.7, 90,  100, 5000, 15,   50,  1.7, 'S1.4E'),
    row(20, [1, 1.4],   0.3, 'O2', 0.7, 90,  100, 5000, 15.5, 50,  1.8, 'S1.5E'),
    row(22, [0.8, 1.2], 0.3, 'O2', 0.7, 100, 100, 5000, 16,   100, 1.8, 'S1.5E'),
    row(25, [0.6, 1],   0.3, 'O2', 0.8, 100, 100, 5000, 17,   100, 1.9, 'S1.5E'),
    row(30, [0.4, 0.6], 0.3, 'O2', 0.8, 100, 100, 5000, 19,   100, 2.0, 'S1.7E'),
    row(35, [0.3, 0.5], 0.3, 'O2', 1,   100, 100, 5000, 21,   100, 2.2, 'S1.7E'),
    row(40, [0.2, 0.4], 0.3, 'O2', 1.2, 100, 100, 5000, 24,   100, 2.5, 'S1.7E'),
  ]),
  stainless_steel: Object.freeze([
    row(1,  [30, 60],    0.5, 'N2', 10, 90,  100, 5000, -1,    0,   20,  'S2.0C'),
    row(2,  [24, 45],    0.5, 'N2', 10, 90,  100, 5000, -2,    0,   20,  'S2.0C'),
    row(3,  [20, 35],    0.5, 'N2', 10, 90,  100, 5000, -2.5,  0,   20,  'S2.0C'),
    row(4,  [18, 30],    0.5, 'N2', 10, 100, 100, 5000, -3,    0,   20,  'S2.0C'),
    row(5,  [14, 22],    0.5, 'N2', 10, 100, 100, 5000, -3,    0,   38,  'S3.0C'),
    row(6,  [10, 15],    0.5, 'N2', 12, 100, 100, 5000, -3.5,  50,  75,  'S3.0C'),
    row(8,  [7, 12],     0.5, 'N2', 12, 100, 100, 5000, -4.5,  50,  90,  'S4.0C'),
    row(10, [5, 8],      0.3, 'N2', 12, 100, 100, 5000, -5.5,  50,  90,  'S4.0C'),
    row(12, [3, 5],      0.3, 'N2', 12, 100, 100, 5000, -7,    50,  112, 'S5.0C'),
    row(14, [2, 4],      0.3, 'N2', 12, 100, 100, 5000, -9,    50,  112, 'S5.0C'),
    row(16, [2, 3],      0.3, 'N2', 14, 100, 100, 5000, -11,   50,  112, 'S5.0C'),
    row(18, [1.5, 2.5],  0.3, 'N2', 14, 100, 100, 5000, -12,   100, 112, 'S5.0C'),
    row(20, [0.8, 1.2],  0.3, 'N2', 14, 100, 100, 5000, -12.5, 100, 112, 'S5.0C'),
    row(25, [0.5, 1],    0.3, 'N2', 10, 100, 70,  300,  -14,   100, 95,  'S6.0C'),
    row(30, [0.3, 0.6],  0.3, 'N2', 10, 100, 60,  300,  -16,   100, 95,  'S6.0C'),
    row(35, [0.15, 0.4], 0.3, 'N2', 10, 100, 100, 200,  -17,   100, 95,  'S6.0C'),
    row(40, [0.1, 0.3],  0.3, 'N2', 10, 100, 100, 200,  -20,   100, 95,  'S6.0C'),
  ]),
});

/** Exact lookup only — returns null for any thickness not printed on the chart. */
export function lookupParams(material, thickness) {
  const table = CUT_PARAMS[material];
  if (!table) return null;
  const t = Number(thickness);
  return table.find(r => Math.abs(r.thickness - t) < 1e-9) || null;
}

export function thicknessesFor(material) {
  return (CUT_PARAMS[material] || []).map(r => r.thickness);
}
