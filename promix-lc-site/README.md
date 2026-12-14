# Promix LC — website

Public website for **Promix LC** (laser cutting): company and machine presentation, services and materials, plus an online order flow. The customer uploads CAD files, builds a BOM, sees an instant estimated price and sends the order.

- Romanian first, English toggle (RO/EN)
- Layout follows the Promix Precast site (cofraje-prefabricate-beton.ro): white header with a diagonal brand
  panel, dark hero, brand-colour stats and CTA bands, light sections, anthracite four-column footer.
  Brand colour is deep green (`--brand*` variables at the top of `assets/css/site.css`; change them to
  re-colour the whole site). The logo is the Promix gear split by a laser cut, drawn in the Precast style.
  No Precast photos or texts are used.
- Real footage of the HSG G6025X PRO: a muted background loop in the hero (pause button; not loaded for
  visitors who ask for reduced motion or data saving), a 40-second showreel and a photo gallery with a
  lightbox in the *Din fabrică* section, and a real photo of the machine in *Mașina*. See *Photos and video*.
- Motion:
  - pages morph into each other with cross-document View Transitions (`@view-transition` in `site.css` plus `assets/js/vt.js`, a classic script in `<head>`)
  - a home card or part figure grows into the page's hero, then back; the header stays put and the nav underline slides
  - the "Ce tăiem" section has a morphing contour cut by a laser spot (`assets/js/motion.js`), hero drawings are cut in, and hero glow shapes morph
  - all of it is off for visitors who ask for reduced motion; text never depends on it
  - browsers without View Transitions (e.g. Firefox) navigate normally
- Plain HTML/CSS/JS with no build step; zero-framework Node server
- Separate from the AutomatiX desktop app: nothing outside this folder is used or changed

## Run

```bash
cd promix-lc-site
npm start          # http://localhost:8080
npm run dev        # same, restarts on file changes
npm test           # pricing, DXF, geometry and server tests (node:test)
```

Requirements:

- Node.js **20 or newer**.
- `npm install` is only needed for e-mail (it installs `nodemailer`, an optional dependency). The site works without it.

Configuration lives in `.env`; copy `.env.example`. Variables:

| Variable | Default | Purpose |
|---|---|---|
| `PORT` / `HOST` | `8080` / `0.0.0.0` | Listen address |
| `DATA_DIR` | `./data` | Where orders and uploaded files are stored. Never served over HTTP. Dirs are 0700, files 0600. |
| `MAX_FILE_MB` / `MAX_FILES` | `25` / `20` | Upload limits. Keep them equal to `upload` in `site-config.js`. |
| `RATE_LIMIT_ORDERS` / `RATE_LIMIT_WINDOW_MIN` | `6` / `10` | Order submissions allowed per IP per window |
| `TRUST_PROXY` | `0` | Set to `1` behind a proxy. The rate limit then uses `CF-Connecting-IP`, or else the last `X-Forwarded-For` entry. |
| `SMTP_*`, `MAIL_FROM`, `NOTIFY_TO`, `ATTACH_MAX_MB` | — | Optional e-mail: staff notification plus customer acknowledgement |

## Domain

The site's address is **debitare-laser-neamt.ro** (registered at RoTLD). The link-preview tags in `index.html` and the showreel's end card (`tools/media/endcard.html`, rendered with `node tools/media/render-endcard.cjs`) use it. It can point either to the PHP hosting package (see *Preview on free PHP hosting*) or, through Cloudflare, to the Node server below.

Connecting it to InfinityFree (full steps in Romanian in `CITESTE-MA.txt`, section 8). The order matters: InfinityFree's *Add Domain* checks live DNS and refuses a domain that does not already use its nameservers. This domain has no DNS host yet, so there is nowhere for InfinityFree's CNAME verification to go.

1. RoTLD domadmin: start the holder data validation (*Validați acum*). Set the nameservers to `ns1.infinityfree.com` and `ns2.infinityfree.com` (the ones for `if0_` accounts), leave DS empty (InfinityFree has no DNSSEC), and confirm the change from RoTLD's e-mail.
2. Once the delegation is live, open InfinityFree's hosting account and go to *Domains → Add Domain → Custom Domain*, with *Make Alias Of* set to `laser.infinityfreeapp.com`. The domain then serves the same `htdocs`, so orders and `inc/config.php` stay in one place.
3. *Free SSL Certificates*: request a Let's Encrypt certificate for the base domain, which covers `www`. Let the tool create its CNAME records, then install the certificate. Custom-domain certificates are not renewed automatically, so request a new one about every 60–90 days.
4. When `https://debitare-laser-neamt.ro` works, rebuild with `--redirect`.

**Search engines.** The page is indexable:
- no `noindex` header (the `.htaccess` line is gone, and `server.mjs` sends it only while `draftMode` is on)
- `<link rel="canonical">` to `https://debitare-laser-neamt.ro/`, so the free subdomain and `www` count as the same page
- `robots.txt` with the sitemap, `sitemap.xml` (home + service pages, no `lastmod` to keep stale), and a local title and description ("Debitare laser Neamț")
- JSON-LD (`Organization` + `WebSite`): name, URL, phone (a test keeps it equal to `site-config.js`) and a 512 px PNG logo (`node tools/media/render-logo-png.cjs`). The CSP does not apply to JSON-LD, which is data, not script. Add `LocalBusiness` once there is a street address, which Google requires for it.

**Service pages.** One Romanian page per kind of search, each with its own title, description, canonical link, breadcrumb and `BreadcrumbList`/`Service` JSON-LD, linked from the home page's service cards and footer:
- main menu (the header of every page, home included: Acasă · Mașina · Servicii · Materiale · Proces · Contact): `/masina-debitare-laser/` (verified specs from `site-config.js`, photos, showreel), `/servicii-debitare-laser/` (hub: one card per service and part page, breadcrumb parent of both), `/materiale-grosimi-tabla/` (table from the process charts), `/cum-lucram/` (the five steps), `/contact/` (only the configured contact data);
- services: `/debitare-laser-otel/`, `/debitare-laser-inox/`, `/indoire-tabla-abkant/`, `/piese-metalice-la-comanda/` (hub of the part pages), `/prototipuri-debitare-laser/`, `/productie-serie-piese-metalice/`, `/repere-metalice-utilaje-echipamente/`;
- parts (one per figure in the home page's "Ce tăiem" section, breadcrumb Servicii › Piese metalice la comandă): `/flanse-taiate-laser/`, `/placi-de-baza-ancoraj/`, `/gusee-rigidizari-metalice/`, `/suporti-console-metalice/`, `/discuri-roti-capace-metalice/`, `/tabla-perforata-la-comanda/`;
- guides: `/pret-debitare-laser/`, `/fisier-dxf-debitare-laser/`, `/intrebari-frecvente/`.

Every page links to every other through the header and the footer (Navigare / Servicii / Piese columns); the side panel lists the pages of its own kind. The menu underlines the current page, or Servicii on a service or part page. They are generated: edit the text in `tools/pages/content-main.mjs` (main menu; `<!--block:specs-->`, `materials`, `cards:service`, `cards:part` and `contact` lines are filled from the data), `tools/pages/content.mjs` (the first seven services and guides) or `tools/pages/content-more.mjs` (the rest, with `{{CS_RANGE}}`-style tokens and `{{photo:…}}` lines), then run `node tools/pages/build-pages.mjs` (it also writes `sitemap.xml`; `--check` reports stale files, and a test fails if you forget). Thickness lists come from `cut-params.js`, phone and company data from `site-config.js`. Write only verified facts there: `test/pages.test.mjs` rejects unverified machine specs, kW, tolerances (±), lead times, prices, certifications and aluminium while it is not validated. The pages use `assets/js/page.js` (menu only) and the shared stylesheet. There are no town pages on purpose: near-identical pages per town count as doorway pages for Google.

The page opens in Romanian for every new visitor, crawlers included; English comes from the RO/EN switch (remembered) or `/?lang=en`. Search Console and Business Profile steps (Romanian) are in `CITESTE-MA.txt`, section 10.

On InfinityFree's free plan the host's JavaScript check lets Google's crawler through, but not Search Console's test fetchers. Expect false "Couldn't fetch" on the sitemap, 403/5xx in the live URL test, and possibly no "Request indexing". Judge by the Page indexing report, Crawl stats and the robots.txt report instead. A Domain property needs a DNS TXT record, which InfinityFree's free nameservers don't support, so use a URL-prefix property verified with the HTML file. Link previews (WhatsApp, Facebook) are blocked by the same check.

If RoTLD rejects InfinityFree's nameservers, the fallback is Cloudflare DNS: InfinityFree's verification CNAME, then an A record to the account's website IP and a `www` CNAME.

## Publish on laser.automatix.online

The site runs on the same Windows server as automatix.online and goes out through the same Cloudflare tunnel (tunnel `eb0fd8b3-…`, config in `C:\cloudflared\config.yml`). It listens only on `127.0.0.1:3900`, so it is reachable only through the tunnel.

**One-time setup, on the server:**

1. Update the app folder (`C:\APLICATIE AUTOMATIX\Automatix-NEW`) so it contains `promix-lc-site\`, `Instaleaza-Site-Laser.cmd` and the updated `scripts\automatix-launcher.ps1`.
2. Double-click **`Instaleaza-Site-Laser.cmd`**. It does the following, and is safe to re-run:
   - checks node and cloudflared, and runs the site's tests
   - adds the `laser.automatix.online → http://localhost:3900` rule to `C:\cloudflared\config.yml`. It backs up the file first, validates it with `cloudflared ingress validate`, and restores the backup if validation fails.
   - creates the DNS record with `cloudflared tunnel route dns <tunnel> laser.automatix.online`. This needs `cert.pem` in `%USERPROFILE%\.cloudflared`. Without it, add the record by hand in Cloudflare → DNS: `CNAME laser → <tunnel-id>.cfargotunnel.com` (Proxied).
   - starts the site and restarts **only** cloudflared. The ERP keeps running; the public URLs blink for a few seconds.
   - checks `https://laser.automatix.online/api/health`
3. Optional: e-mail. Put the `SMTP_*`, `MAIL_FROM` and `NOTIFY_TO` values in `promix-lc-site\.env` (see `.env.example`), then run `npm install` in `promix-lc-site\` for nodemailer. Without SMTP, orders are saved only in `promix-lc-site\data\orders\`.

**After that:**
- **Start-Automatix.cmd** also starts the site. It uses `promix-lc-site\deploy\start-site.ps1` and logs to `logs\laser-site.log`.
- **Stop-Automatix.cmd** also stops it.
- To restart only the site after an update, run: `powershell -ExecutionPolicy Bypass -File promix-lc-site\deploy\start-site.ps1`

Port, host and data folder are set by `start-site.ps1`, and those settings win over `.env`; use `.env` only for e-mail. While `draftMode` is on, every response carries `X-Robots-Tag: noindex`, so the preview with demo prices stays out of search engines.

## What the site does

| Section | Content |
|---|---|
| Hero | Real footage of the machine (muted video loop); links to the configurator and to the factory video |
| Machine | HSG G6025X PRO: photo and spec sheet. Unverified specs are flagged; see draft mode below. |
| Din fabrică | Showreel and photo gallery from the factory |
| Services, Materials | Services offered, including press brake bending (no press brake specs are published until they are given). Thickness range per material, taken from the HSG 12 kW process charts (`cut-params.js`, chart v25.03 V2.0). |
| **Order online** | Upload, BOM, instant estimate, contact details, send |
| Process, Parts, Contact | How an order runs (A: customer material, B: Promix supplies), examples, contact |

### Order flow

1. **Upload.** Accepted formats: DXF, DWG, STEP/STP, PDF, AI, SVG, ZIP (default max 20 files × 25 MB).
   - **DXF** files are analysed in the browser: cut length, pierces (contours), bounding box, holes and net area. Each one is priced instantly.
   - **Other formats** are accepted as *manual review* lines. They are shown in the BOM but not priced.
2. **BOM.** Each line has:
   - material, thickness and grade (material and thickness are pre-filled from the file name, e.g. `flansa_10mm.dxf`)
   - quantity
   - optional **press brake bending** (*Îndoire pe abkant*) with bends per piece. Bending is never priced automatically: the line and the summary say it is quoted after the drawing is reviewed, and the customer is asked for the flat pattern as DXF.
   - options: material supplied by the customer or by Promix, deburring, urgent
   - The BOM exports to CSV (Excel-friendly).
3. **Estimate.** The price is broken down into:
   - cutting
   - CAM programming
   - machine setup (one per material and thickness)
   - customer-material handling
   - urgency
   - minimum order
   - VAT
   It can be shown in RON or EUR, and every price is marked *estimate*.
4. **Send.** The customer enters company, contact, e-mail, phone, country, optional VAT ID, project notes and delivery date, and ticks the consent box. The request then gets a number such as `PLC-261212-W5YPG`.
5. **Server.**
   - Validates every field. Each file is checked by **extension and content signature**: renamed executables and scripts are rejected.
   - **Re-analyses and re-prices** each DXF itself; the browser's number is only kept for comparison.
   - Stores `order.json` and the files under `DATA_DIR/orders/<number>/`.
   - E-mails staff, and sends the customer an acknowledgement with no binding price.

**Every price is an estimate. A person reviews the drawings and sends the confirmed quotation.**

### How the price is computed (`public/assets/js/pricing.js`)

Per line, from the DXF geometry and the process chart for that material and thickness:

- **Beam time** = cut length ÷ cutting speed. The speed is the chart value (minimum of the range by default, `speedBasis`).
- **Pierce time** = contours × pierce seconds for that thickness.
- **Motion time** = beam time × allowance + rapid moves per contour.
- **Gas** = (beam + pierce time) × chart consumption (Nm³/h) × gas price. O₂ and N₂ are priced separately.
- **Sheet handling** is shared between the parts of each material and thickness group.
- **Material** (only when Promix supplies it) = bounding-box area × (1 + scrap) × thickness × density × price/kg.
- **Deburring** (optional) = cut length × deburring rate.

Pricing rules:

- Cutting is never priced per metre: it comes from machine time and gas.
- No extrapolation: a thickness that is not in the chart goes to manual review.
- Parts bigger than the working area go to manual review.
- Aluminium and other non-validated materials go to manual review.

## Before launch — checklist

Edit these files only. No code changes are needed.

**`public/assets/js/site-config.js`**
- [ ] Fill in `company`: legal name, CUI, Reg. Com., address, phone, e-mail, hours. Empty fields are hidden, and nothing is invented.
- [ ] Check every `machine` spec against the nameplate, invoice and documentation, and set `verified: true`. **12 kW** and **6000 × 2500 mm** are still `verified: false`.
- [x] `draftMode: false` (since the site went public on debitare-laser-neamt.ro). Unverified items are hidden; set it back to `true` to see them with the amber *de confirmat / to confirm* tag.
- [ ] Aluminium: keep `validated: false` (manual review) until its process parameters exist.

**`public/assets/js/pricing-config.js`** — every value there is a **DEMO** placeholder.
- [ ] Enter the real values:
  - machine hourly rate
  - gas prices
  - material prices per kg
  - fees (programming, setup, customer material, deburring, urgent surcharge, minimum order)
  - EUR rate
  - VAT rate
- [ ] Then set `configured: true`. Until then every estimate carries a "demo tariffs" warning.
- [ ] Confirm the **pressure unit** in the charts (`PRESSURE_UNIT_CONFIRMED` in `cut-params.js`). It isn't shown publicly, but it is used internally.

**Content and legal**
- [ ] Add a privacy notice (GDPR) page and link it from the consent checkbox and the footer.
- [ ] Replace the drawn part illustrations with real photos of your parts, if you want.
- [ ] Configure SMTP (`.env`) and send a test order.

**Server**
- [x] HTTPS comes from the Cloudflare tunnel (see *Publish on laser.automatix.online*). `start-site.ps1` sets `TRUST_PROXY=1`.
- [ ] Back up `DATA_DIR`. It holds customer files.
- [ ] Decide how long to keep orders and files, and delete them after that.

### What is *not* public, by design

The site shows **selling prices only**. It contains no production costs, supplier prices, margins, salaries or internal dashboards, and none should be added. Internal ERP features such as quotation approval, production planning and costing are out of scope for this site.

## Preview on free PHP hosting (InfinityFree)

For a quick online preview to send to clients, without the Node server:

```bash
tools/build-infinityfree.sh             # → dist/promix-lc-infinityfree.zip (first install: htdocs/ + CITESTE-MA.txt)
                                        #   dist/promix-lc-infinityfree-actualizare.zip (update: same, without inc/config.php)
tools/build-infinityfree.sh --redirect  # same, with .htaccess sending every visitor to https://debitare-laser-neamt.ro
```

- `hosting/infinityfree/` holds the PHP side: root `.htaccess` (same security headers as `server.mjs`), `api/order.php` (same request/reply format as `POST /api/order`, same field, file and BOM checks), `admin/` (password-protected list of orders and file downloads), `inc/config.php` (admin password, optional SMTP), `data/` (orders, blocked to visitors).
- InfinityFree has no PHP `mail()`, so e-mails go through an SMTP account (e.g. Gmail with an App password); without one, orders are only visible in `/admin/`.
- The build lowers the upload limits to what the host accepts (8 MB per file, 10 files, 18 MB per order) and fails if a file is over InfinityFree's size limits.
- **The PHP side does not re-price orders**: it stores the browser's estimate marked as `source: browser`. Every quotation is confirmed by a person anyway; the Node server remains the production setup.
- The update zip leaves out `inc/config.php`, so uploading a new version over a live site never resets the admin password or the SMTP settings.
- `--redirect` turns on the `.htaccess` rules marked `#R`: the free subdomain, `www` and plain `http` all redirect (301) to `https://debitare-laser-neamt.ro`. Build it only once that address has a working certificate.
- Step-by-step upload instructions (Romanian): `hosting/infinityfree/CITESTE-MA.txt`.

## Photos and video

Everything in `public/assets/media/` is built from the original phone photos and clips, which are **not** in
the repo (they are large and carry the phone's GPS location). Audio is dropped and all camera metadata is
stripped; `test/page.test.mjs` fails if any published file still carries it.

```bash
# originals in one folder, found by the number in their name (IMG_23501.mp4, 23508.jpg, ...)
tools/make-media.sh  /path/to/originals /tmp/media-work tools/media/endcard.jpg   # hero-loop.mp4, showreel.mp4
python3 tools/make-photos.py /path/to/originals /tmp/media-work                   # WebP photos, posters, og image
```

The shots, cuts and crops are listed at the top of both scripts; change them there and re-run.
`tools/media/endcard.jpg` is the showreel's last frame (logo + address): edit `tools/media/endcard.html` and run `node tools/media/render-endcard.cjs`.
To add more photos, put them in `public/assets/media/` and copy one of the `.shot` links in `#fabrica`.

## DXF analysis — limits

The DXF parser (`public/assets/js/dxf.js`, `geometry.js`) is pure JS. The browser and the server run the same code.

- **Supported:** ASCII DXF, 2D only.
- **Entities:** LINE, ARC, CIRCLE, LWPOLYLINE and POLYLINE with bulges, SPLINE, ELLIPSE, and INSERT blocks nested up to 8 levels.
- **Units:** `$INSUNITS` is read; unitless files are assumed to be mm.
- **Ignored:** text, hatches and dimensions.
- **Not supported:** binary DXF and 3D polylines. These lines go to manual review with a warning.
- **Pierces** = number of contours. Lead-ins, common-line cutting and micro-joints are not modelled.
- **Open contours:** gaps over 0.05 mm leave a contour open and the customer sees a warning. Only exact duplicate segments are removed.
- **Splines** defined only by fit points come out slightly short.
- **Size cap:** 200 000 primitives or 2 M points, to keep the browser responsive.

## Files

```
server.mjs                 HTTP server: static files + POST /api/order + /api/health
lib/validate.mjs           field, file-signature and BOM validation
lib/store.mjs              order numbers + storage (0700/0600)
lib/mailer.mjs             optional e-mails (nodemailer)
public/index.html          the site (RO source text; EN in i18n.js)
public/<slug>/index.html   Romanian service and guide pages, GENERATED from tools/pages/ (don't edit)
public/assets/js/
  site-config.js           company, machine specs, materials, upload limits  ← edit
  pricing-config.js        tariffs (DEMO until configured)                    ← edit
  cut-params.js            HSG 12 kW process charts, carbon (O₂) + stainless (N₂)
  pricing.js               pricing engine (shared browser/server)
  dxf.js, geometry.js      DXF parser + contour analysis (shared browser/server)
  configurator.js          upload / BOM / estimate / order UI
  app.js, media.js, i18n.js page rendering, hero video / showreel / gallery lightbox, RO/EN
  page.js                  header and mobile menu of the service pages
public/assets/media/       edited photos (WebP), hero loop + showreel (MP4, muted), posters, og image
public/assets/img/         logo for the green header panel, the dark footer and white pages; mark; favicon
                           (text converted to outlines, so no font is needed to render them)
public/assets/fonts/       Montserrat (headings) and Inter (text), self-hosted (SIL OFL, licences included)
public/samples/            two example DXF parts for the "try a sample" button
test/                      node:test suites + DXF fixtures
hosting/infinityfree/      PHP version of the order endpoint + admin, for free PHP hosting previews
tools/                     logo generator, photo/video build scripts (make-photos.py, make-media.sh),
                           build-infinityfree.sh (zip for PHP hosting)
tools/pages/               content.mjs (text of the service pages) + build-pages.mjs (pages + sitemap.xml)
```
