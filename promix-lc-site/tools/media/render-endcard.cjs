// Renders the showreel's last frame: node tools/media/render-endcard.cjs  →  tools/media/endcard.jpg
// Edit endcard.html (logo + site address), run this, then tools/make-media.sh with endcard.jpg.
const path = require('node:path');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + path.join(__dirname, 'endcard.html'));
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(__dirname, 'endcard.jpg'), type: 'jpeg', quality: 92 });
  await b.close();
})();
