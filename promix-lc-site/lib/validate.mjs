/**
 * Input validation for order requests: text fields, BOM lines and uploaded files.
 * Files are checked by extension AND by content signature, so a renamed
 * executable is rejected even if it carries an allowed extension.
 */
import path from 'node:path';

export const ALLOWED_EXT = ['.dxf', '.dwg', '.step', '.stp', '.pdf', '.ai', '.svg', '.zip'];
export const MATERIALS = ['carbon_steel', 'stainless_steel', 'aluminium', 'other'];
export const SUPPLY = ['client', 'promix'];
export const UNITS = ['mm', 'cm', 'm', 'in', 'ft'];

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;
const PHONE_RE = /^[+()0-9 .\-/]{6,25}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const str = (v) => (typeof v === 'string' ? v.trim() : '');
// strip control characters (keep \n and \t in long texts)
const clean = (s, multiline) => s.replace(multiline ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, '');

/** Validate the customer / order text fields. Returns { data, errors }. */
export function validateFields(fd, { today = new Date() } = {}) {
  const errors = {};
  const get = (k, max, { required = false, multiline = false } = {}) => {
    const v = clean(str(fd.get(k)), multiline);
    if (required && !v) errors[k] = 'required';
    else if (v.length > max) errors[k] = 'too_long';
    return v.slice(0, max);
  };
  const data = {
    company: get('company', 160, { required: true }),
    contact: get('contact', 120, { required: true }),
    email: get('email', 160, { required: true }),
    phone: get('phone', 40, { required: true }),
    country: get('country', 80, { required: true }),
    vat: get('vat', 40),
    project: get('project', 4000, { multiline: true }),
    finishing: get('finishing', 2000, { multiline: true }),
    notes: get('notes', 4000, { multiline: true }),
    deliveryDate: get('delivery_date', 10),
    supply: get('supply', 10) || 'client',
    deburring: str(fd.get('deburring')) === '1',
    urgent: str(fd.get('urgent')) === '1',
    lang: str(fd.get('lang')) === 'en' ? 'en' : 'ro',
    consent: str(fd.get('consent')) === '1',
  };
  if (data.email && !errors.email && !EMAIL_RE.test(data.email)) errors.email = 'invalid';
  if (data.phone && !errors.phone && !PHONE_RE.test(data.phone)) errors.phone = 'invalid';
  if (!SUPPLY.includes(data.supply)) errors.supply = 'invalid';
  if (data.vat && !/^[A-Za-z0-9 .\-]{2,40}$/.test(data.vat)) errors.vat = 'invalid';
  if (data.deliveryDate) {
    if (!DATE_RE.test(data.deliveryDate) || Number.isNaN(Date.parse(data.deliveryDate + 'T00:00:00Z'))) errors.delivery_date = 'invalid';
    else {
      const d0 = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
      if (Date.parse(data.deliveryDate + 'T00:00:00Z') < d0.getTime()) errors.delivery_date = 'past';
    }
  }
  if (!data.consent) errors.consent = 'required';
  return { data, errors };
}

/** Safe file name for storage (keeps the extension, ASCII only). */
export function sanitizeName(name) {
  const base = path.basename(String(name || 'file')).normalize('NFKD').replace(/[̀-ͯ]/g, '');
  const ext = path.extname(base).toLowerCase();
  const stem = base.slice(0, base.length - ext.length).replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^[._]+/, '').slice(0, 80) || 'file';
  return stem + ext.replace(/[^a-z0-9.]/g, '');
}

const startsWith = (buf, sig) => buf.length >= sig.length && sig.every((b, i) => buf[i] === b);
const ascii = (buf, n = 2048) => buf.subarray(0, n).toString('latin1');

/** Known-dangerous signatures, rejected whatever the extension. */
export function looksExecutable(buf) {
  return startsWith(buf, [0x4d, 0x5a])                       // MZ  (Windows PE)
    || startsWith(buf, [0x7f, 0x45, 0x4c, 0x46])              // ELF
    || startsWith(buf, [0xcf, 0xfa, 0xed, 0xfe]) || startsWith(buf, [0xfe, 0xed, 0xfa, 0xce]) // Mach-O
    || startsWith(buf, [0xca, 0xfe, 0xba, 0xbe])
    || startsWith(buf, [0x23, 0x21]);                         // #! script
}

/** Content check per extension. Returns null when OK, else an error code. */
export function checkSignature(ext, buf) {
  if (buf.length === 0) return 'empty';
  if (looksExecutable(buf)) return 'executable';
  const head = ascii(buf);
  switch (ext) {
    case '.pdf': return head.startsWith('%PDF-') ? null : 'signature';
    case '.ai':  return head.startsWith('%PDF-') || head.startsWith('%!PS') ? null : 'signature';
    case '.zip': return startsWith(buf, [0x50, 0x4b, 0x03, 0x04]) || startsWith(buf, [0x50, 0x4b, 0x05, 0x06]) ? null : 'signature';
    case '.dwg': return /^AC10\d\d/.test(head) ? null : 'signature';
    case '.step':
    case '.stp': return /^\s*ISO-10303-21/.test(head) ? null : 'signature';
    case '.svg': return /<svg[\s>]/i.test(ascii(buf, 8192)) && !/\x00/.test(head) ? null : 'signature';
    case '.dxf':
      if (head.startsWith('AutoCAD Binary DXF')) return null;
      return /^\s*0\s*\r?\n\s*(SECTION|EOF)/.test(head) || /\n\s*0\s*\r?\n\s*SECTION/.test(head) ? null : 'signature';
    default: return 'extension';
  }
}

/**
 * Validate uploaded File objects (from Request.formData()).
 * Returns { files: [{ original, safe, ext, buffer, size }], errors: [{ name, code }] }.
 */
export async function validateFiles(list, { maxFiles, maxFileBytes }) {
  const files = [];
  const errors = [];
  const real = list.filter(f => f && typeof f === 'object' && typeof f.arrayBuffer === 'function' && f.size > 0);
  if (real.length > maxFiles) return { files: [], errors: [{ name: '*', code: 'too_many' }] };
  const seen = new Set();
  for (const f of real) {
    const original = String(f.name || 'file').slice(0, 200);
    const ext = path.extname(original).toLowerCase();
    if (!ALLOWED_EXT.includes(ext)) { errors.push({ name: original, code: 'extension' }); continue; }
    if (f.size > maxFileBytes) { errors.push({ name: original, code: 'too_large' }); continue; }
    const buffer = Buffer.from(await f.arrayBuffer());
    const sig = checkSignature(ext, buffer);
    if (sig) { errors.push({ name: original, code: sig }); continue; }
    let safe = sanitizeName(original);
    for (let i = 2; seen.has(safe.toLowerCase()); i++) safe = sanitizeName(original).replace(/(\.[a-z0-9]+)?$/, `-${i}$1`);
    seen.add(safe.toLowerCase());
    files.push({ original, safe, ext, buffer, size: buffer.length });
  }
  return { files, errors };
}

/** Validate the BOM JSON sent by the configurator. Lines reference files by original name. */
export function validateBom(raw, fileNames) {
  if (!raw) return { lines: [], errors: [] };
  let arr;
  try { arr = JSON.parse(String(raw)); } catch { return { lines: [], errors: ['bom_json'] }; }
  if (!Array.isArray(arr)) return { lines: [], errors: ['bom_json'] };
  if (arr.length > 200) return { lines: [], errors: ['bom_too_long'] };
  const names = new Set(fileNames);
  const lines = [];
  const errors = [];
  arr.forEach((l, i) => {
    const material = MATERIALS.includes(l?.material) ? l.material : null;
    const thickness = l?.thickness === null || l?.thickness === '' || l?.thickness === undefined ? null : Number(l.thickness);
    const qty = Number(l?.qty);
    const file = typeof l?.file === 'string' ? l.file.slice(0, 200) : null;
    if (!material) errors.push(`line_${i}_material`);
    if (thickness !== null && !(thickness > 0 && thickness <= 100)) errors.push(`line_${i}_thickness`);
    if (!Number.isInteger(qty) || qty < 1 || qty > 100000) errors.push(`line_${i}_qty`);
    if (file && !names.has(file)) errors.push(`line_${i}_file`);
    const bending = l?.bending === true;
    // bends: a JSON whole number or a digits-only string, 1–50 (same rule as plc_validate_bom in PHP).
    const rawBends = bending ? l?.bends : null;
    let bends = null;
    if (rawBends !== null && rawBends !== undefined && rawBends !== '') {
      const v = typeof rawBends === 'number' ? rawBends : (typeof rawBends === 'string' && /^\d+$/.test(rawBends) ? Number(rawBends) : NaN);
      if (Number.isInteger(v) && v >= 1 && v <= 50) bends = v;
      else errors.push(`line_${i}_bends`);
    }
    lines.push({
      id: String(l?.id ?? i).slice(0, 40),
      name: clean(str(l?.name), false).slice(0, 120) || file || `Poz. ${i + 1}`,
      file,
      material,
      grade: clean(str(l?.grade), false).slice(0, 60),
      thickness,
      qty,
      units: UNITS.includes(l?.units) ? l.units : null,
      bending,          // press brake bending requested (quoted manually, never priced automatically)
      bends,            // bends per piece, if the customer gave it
    });
  });
  return { lines, errors };
}
