import { ipcRegister } from '../commands/registry';
import { withAuthenticatedUser } from '../middleware/auth';
import { CommandError } from '../middleware/errors';
import fs from 'fs';
import path from 'path';
import { resolveSandboxPath } from './system';


let XLSX: any = null;
function getXLSX() {
  if (!XLSX) XLSX = require('xlsx');
  return XLSX;
}

// True only inside the Electron desktop app, where the path comes from the
// user's own native file picker on their own machine.
const IN_ELECTRON = !!(process.versions as Record<string, string | undefined>).electron;
const SPREADSHEET_EXT = new Set(['.xlsx', '.xlsm', '.xls', '.ods', '.csv']);
const MAX_SPREADSHEET_BYTES = 25 * 1024 * 1024;
// Column names that would write onto Object.prototype if used as plain keys.
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function registerBomImportHandlers(): void {
  ipcRegister('read_excel_file', async (args: any) => {
    return withAuthenticatedUser(args?.token, () => {
      const sheetName = args.sheet_name;

      // On the web server this command used to open ANY path the caller named
      // — and SheetJS happily parses plain text as CSV, so a signed-in user
      // could read server files (.env, data/.dbkey, …) back as "rows". The
      // server now only reads inside the documents sandbox; the desktop app
      // keeps taking the absolute path its own file dialog returned.
      const filePath: string = IN_ELECTRON ? String(args.file_path || '') : resolveSandboxPath(args.file_path);

      if (!SPREADSHEET_EXT.has(path.extname(filePath).toLowerCase())) {
        throw CommandError.badRequest('Tip de fișier neacceptat (doar .xlsx, .xlsm, .xls, .ods, .csv)');
      }
      if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        throw CommandError.notFound('Fișierul nu a fost găsit');
      }
      // The bundled SheetJS has known ReDoS / prototype-pollution advisories on
      // crafted files; a size cap bounds the work an upload can cause.
      if (fs.statSync(filePath).size > MAX_SPREADSHEET_BYTES) {
        throw CommandError.badRequest('Fișier prea mare (max 25 MB)');
      }

      const xlsx = getXLSX();
      const workbook = xlsx.readFile(filePath);
      const sheetNames = workbook.SheetNames;

      if (sheetNames.length === 0) {
        throw CommandError.badRequest('Fișierul nu conține niciun sheet');
      }

      const targetSheet = sheetName && sheetNames.includes(sheetName) ? sheetName : sheetNames[0];
      const worksheet = workbook.Sheets[targetSheet];
      const jsonData = xlsx.utils.sheet_to_json(worksheet, { header: 1 });

      if (jsonData.length === 0) {
        return { headers: [], rows: [], sheet_names: sheetNames };
      }

      const headers = (jsonData[0] as any[]).map((h: any) => String(h || ''));
      const rows = jsonData.slice(1).map((row: any[]) => {
        // Null-prototype rows: a header named "__proto__" stays an ordinary key.
        const obj: Record<string, string> = Object.create(null);
        headers.forEach((h, i) => { if (!UNSAFE_KEYS.has(h)) obj[h] = String(row[i] ?? ''); });
        return obj;
      });

      return { headers, rows, sheet_names: sheetNames };
    });
  });
}
