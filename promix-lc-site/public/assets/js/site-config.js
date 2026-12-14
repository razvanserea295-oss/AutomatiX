/**
 * Promix LC — site configuration. Edit this file; no code changes needed.
 *
 * DRAFT MODE: while `draftMode` is true, anything not yet verified is shown with
 * an amber "de confirmat / to confirm" tag so you can see what is missing.
 * Before going live set `draftMode: false` — unverified items are then HIDDEN,
 * never published as fact.
 */
export const SITE = {
  draftMode: false,

  brand: 'Promix LC',

  // Company / legal details shown in the footer and contact section.
  // Leave '' for anything you don't want shown. Nothing here is invented.
  company: {
    legalName: '',          // e.g. 'PROMIX ... S.R.L.'
    cui: '',                // CUI / VAT ID
    regCom: '',             // Nr. Reg. Com. (J../..../....)
    address: '',            // production hall address
    city: '',
    country: 'România',
    phone: '0729 770 003',  // shown as written in the contact list and on the call button; the link dials +40 729 770 003
    phoneName: 'Matei',     // person who answers that number (shown next to it); '' to hide
    email: '',              // public sales address
    hours: '',              // e.g. 'Luni–Vineri 08:00–16:30'
    mapsUrl: '',            // Google Maps link (optional)
  },

  /**
   * Machine specifications. `verified: true` only after checking the machine
   * nameplate, purchase invoice and technical documentation.
   */
  machine: {
    manufacturer: { value: 'HSG Laser', verified: true },
    model:        { value: 'G6025X PRO', verified: true },
    technology:   { value: { ro: 'Laser fiber', en: 'Fiber laser' }, verified: true },
    laserPower:   { value: '12 kW', verified: false, note: 'Indicated by the process charts; confirm on nameplate/invoice.' },
    workingArea:  { value: '6000 × 2500 mm', verified: false, note: 'Nominal format associated with "6025"; confirm in documentation.' },
    exchangeTable:{ value: { ro: 'Masă dublă de schimb', en: 'Dual exchange table' }, verified: true },
    control:      { value: { ro: 'Control CNC HSG', en: 'HSG CNC control' }, verified: true },
    camera:       { value: { ro: 'Monitorizare video a zonei de lucru', en: 'Camera monitoring of the work zone' }, verified: true },
    year:         { value: '2026', verified: true },
  },

  /**
   * Materials offered. Thickness lists for carbon & stainless come straight
   * from the 12 kW process charts (see cut-params.js).
   * Aluminium stays hidden until its process parameters are confirmed.
   */
  materials: {
    carbon_steel:    { enabled: true,  validated: true },
    stainless_steel: { enabled: true,  validated: true },
    aluminium:       { enabled: true,  validated: false },   // shown "on request" in draft mode only
  },

  // Upload limits (must match the server's .env MAX_FILE_MB / MAX_FILES).
  // maxTotalMb = all files of one order together; null = no extra limit (PHP hosting sets one).
  upload: {
    maxFileMb: 25,
    maxFiles: 20,
    maxTotalMb: null,
    accept: ['.dxf', '.dwg', '.step', '.stp', '.pdf', '.ai', '.svg', '.zip'],
  },
};
