/**
 * Order storage on disk:  <DATA_DIR>/orders/<number>/order.json + files/
 * Directories are created 0700 and files 0600; nothing under DATA_DIR is ever
 * served over HTTP.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I

export function newOrderNumber(now = new Date()) {
  const yy = String(now.getUTCFullYear()).slice(2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const bytes = crypto.randomBytes(5);
  let rnd = '';
  for (const b of bytes) rnd += ALPHABET[b % ALPHABET.length];
  return `PLC-${yy}${mm}${dd}-${rnd}`;
}

export async function saveOrder(dataDir, record, files) {
  const ordersDir = path.join(dataDir, 'orders');
  await fs.mkdir(ordersDir, { recursive: true, mode: 0o700 });
  let number, dir;
  for (let attempt = 0; attempt < 10; attempt++) {
    number = newOrderNumber();
    dir = path.join(ordersDir, number);
    try { await fs.mkdir(dir, { mode: 0o700 }); break; } catch (e) { if (e.code !== 'EEXIST' || attempt === 9) throw e; }
  }
  const filesDir = path.join(dir, 'files');
  await fs.mkdir(filesDir, { mode: 0o700 });
  const stored = [];
  for (const f of files) {
    const target = path.join(filesDir, f.safe);
    await fs.writeFile(target, f.buffer, { mode: 0o600, flag: 'wx' });
    stored.push({
      original: f.original,
      stored: `files/${f.safe}`,
      size: f.size,
      sha256: crypto.createHash('sha256').update(f.buffer).digest('hex'),
    });
  }
  const full = { number, createdAt: new Date().toISOString(), status: 'new_request', ...record, files: stored };
  await fs.writeFile(path.join(dir, 'order.json'), JSON.stringify(full, null, 2), { mode: 0o600 });
  return { number, dir, record: full };
}
