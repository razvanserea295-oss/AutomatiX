// Renders the logo mark as a 512×512 PNG on white: the logo search engines get in the
// page's structured data (index.html). Run from the repo root:
//   node tools/media/render-logo-png.cjs
// Needs Playwright with Chromium (require('playwright')).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const root = path.join(__dirname, '..', '..');
  const svg = fs.readFileSync(path.join(root, 'public/assets/img/logo-mark.svg'), 'utf8');
  const out = path.join(root, 'public/assets/img/logo-promix-lc-512.png');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
  await p.setContent(`<!doctype html><html><body style="margin:0;width:512px;height:512px;background:#fff;display:grid;place-items:center">
    <div style="width:400px;height:400px;display:grid;place-items:center">${svg.replace('<svg', '<svg style="width:100%;height:100%"')}</div></body></html>`);
  await p.screenshot({ path: out, type: 'png' });
  await b.close();
  console.log(out);
})();
