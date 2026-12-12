/**
 * Promix LC — SELLING tariffs used for the instant estimate.
 *
 * ⚠  ALL VALUES BELOW ARE DEMO PLACEHOLDERS. They are not market prices and not
 *    Promix accounting data. Replace them with your real tariffs, then set
 *    `configured: true`. Until then the site labels every estimate as
 *    "tarife demonstrative / demo tariffs".
 *
 * This file is public (the estimate runs in the browser and is re-computed on
 * the server), so it must contain SELLING prices only — never internal costs,
 * supplier prices, salaries or margins.
 */
export const PRICING = {
  configured: false,

  currency: 'RON',
  eurRate: 5.0,            // DEMO — RON per 1 EUR, for the EUR display toggle
  vatRate: 0.21,           // Romania standard VAT (21% since 1 Aug 2025) — check before launch

  // Billed machine-hour rate (beam-on + piercing + head movement + sheet changes),
  // gas excluded. DEMO: 450 RON/h = "realistic" illustrative scenario from the brief.
  machineRatePerHour: 450,

  // Which end of the chart speed range to use. 'min' = conservative (recommended
  // until real speeds are measured), 'mid' = midpoint.
  speedBasis: 'min',

  // Allowance on top of beam-on time for acceleration/deceleration on corners
  // and small features (fraction of beam time). DEMO.
  motionAllowance: 0.15,

  // Rapid head repositioning between contours, seconds per contour. DEMO.
  rapidSecondsPerContour: 0.8,

  // Pierce time per contour (seconds), by material → chart thickness. DEMO estimates —
  // measure on the machine and replace.
  pierceSeconds: {
    carbon_steel:    { 3: 0.3, 4: 0.4, 5: 0.5, 6: 0.6, 8: 0.8, 10: 1.0, 12: 1.2, 14: 1.5, 16: 1.8, 18: 2.1, 20: 2.5, 22: 3.0, 25: 3.5, 30: 4.5, 35: 5.5, 40: 7.0 },
    stainless_steel: { 1: 0.1, 2: 0.15, 3: 0.2, 4: 0.25, 5: 0.3, 6: 0.4, 8: 0.5, 10: 0.7, 12: 0.9, 14: 1.1, 16: 1.3, 18: 1.6, 20: 2.0, 25: 3.0, 30: 4.0, 35: 5.0, 40: 6.0 },
  },

  // Assist-gas SELLING price per Nm³ — applied to the chart consumption (Nm³/h) for
  // the cutting + piercing time. Carbon steel (O2) and stainless (N2) are
  // deliberately separate. DEMO.
  gasPricePerNm3: { O2: 3.5, N2: 2.5 },

  // Sheet handling (loading/unloading). Dual exchange table → short changeover. DEMO.
  sheetChangeMinutes: 4,
  standardSheetMm: { width: 3000, height: 1500 },

  // Largest part accepted for an instant estimate (bigger → manual review).
  // Uses the nominal G6025 format, which is still to be confirmed.
  maxPartMm: { width: 6000, height: 2500 },

  // When Promix LC supplies the material. Density in kg/dm³ (physical constants);
  // price per kg is a DEMO SELLING price incl. handling of the sheet.
  materials: {
    carbon_steel:    { density: 7.85, pricePerKg: 6.5 },
    stainless_steel: { density: 7.93, pricePerKg: 24 },
  },
  // Extra material charged around each part's bounding box (kerf, skeleton, edge
  // trim) — fraction of the bounding-box area. DEMO.
  scrapAllowance: 0.2,

  // Order-level fees (RON, excl. VAT). DEMO.
  setupFeePerSetup: 100,             // one per distinct material + thickness: nozzle/parameter change, first-piece check
  programmingFeePerPart: 30,         // CAM programming per unique part (per BOM line)
  customerMaterialFee: 60,           // receiving + inspecting customer-supplied material (once per order)
  deburringPerMeter: 3,              // optional deburring, per metre of cut edge
  urgentSurcharge: 0.25,             // +25% on processing (not on material) for urgent orders
  minimumOrderValue: 250,            // orders below this are topped up

  quantity: { min: 1, max: 100000 },
};
