#!/usr/bin/env bash
# Builds the upload packages for PHP hosting (InfinityFree or any Apache + PHP host):
#
#   tools/build-infinityfree.sh [--redirect] [https://other-address]
#
#   dist/promix-lc-infinityfree.zip              first install: htdocs/ + CITESTE-MA.txt
#   dist/promix-lc-infinityfree-actualizare.zip  update for a site already online: the same files
#                                                without inc/config.php, so an upload never
#                                                replaces the admin password or the e-mail settings
#
# Contents of htdocs/: the static site (public/) + hosting/infinityfree/ (.htaccess, api/order.php,
# admin/, inc/, data/). Upload limits in site-config.js are lowered to what the PHP side accepts.
# The canonical links, the link-preview tags (og:url, og:image), the structured data, robots.txt and
# sitemap.xml point to https://debitare-laser-neamt.ro; give another address to point them there instead.
# The service pages (public/<slug>/) are regenerated first, so a phone number changed in site-config.js
# reaches them too.
# --redirect turns on the .htaccess rules that send every visitor to https://debitare-laser-neamt.ro.
# Use it only once that address opens with a valid SSL certificate.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REDIRECT=0; URL=""
for a in "$@"; do
  case "$a" in
    --redirect) REDIRECT=1 ;;
    https://*|http://*) URL="${a%/}" ;;
    *) echo "unknown argument: $a" >&2; exit 2 ;;
  esac
done
[ "$REDIRECT" = 0 ] || [ -z "$URL" ] \
  || { echo "--redirect sends visitors to https://debitare-laser-neamt.ro; do not combine it with another address" >&2; exit 2; }
# Service pages and sitemap.xml are generated from tools/pages/ and site-config.js (phone, company data).
node "$ROOT/tools/pages/build-pages.mjs" >/dev/null

OUT="$ROOT/dist/infinityfree"
rm -rf "$OUT" && mkdir -p "$OUT/htdocs"
cp -R "$ROOT/public/." "$OUT/htdocs/"
cp -R "$ROOT/hosting/infinityfree/." "$OUT/htdocs/"
rm -f "$OUT/htdocs/CITESTE-MA.txt" && cp "$ROOT/hosting/infinityfree/CITESTE-MA.txt" "$OUT/"

# Upload limits the PHP side accepts (inc/config.php) → upload.* in site-config.js.
conf() { sed -n "s/.*'$1' *=> *\([0-9]*\).*/\1/p" "$ROOT/hosting/infinityfree/inc/config.php"; }
MB=$(conf max_file_mb); N=$(conf max_files); TOT=$(conf max_total_mb)
SC="$OUT/htdocs/assets/js/site-config.js"
sed -i -E "s/^( *)maxFileMb: [0-9]+,/\1maxFileMb: $MB,/; s/^( *)maxFiles: [0-9]+,/\1maxFiles: $N,/; s/^( *)maxTotalMb: (null|[0-9]+),/\1maxTotalMb: $TOT,/" "$SC"
grep -q "maxFileMb: $MB," "$SC" && grep -q "maxFiles: $N," "$SC" && grep -q "maxTotalMb: $TOT," "$SC" \
  || { echo "could not set the upload limits in site-config.js" >&2; exit 1; }

# InfinityFree deletes files over 10 MB (1 MB for .html/.php/.js) and .htaccess over 10 kB.
big=$(find "$OUT/htdocs" -type f \( \( -name '*.html' -o -name '*.php' -o -name '*.js' \) -size +1000k -o -name .htaccess -size +9k -o -size +9900k \) -print)
[ -z "$big" ] || { echo "files too large for InfinityFree:" >&2; echo "$big" >&2; exit 1; }

if [ -n "$URL" ]; then
  find "$OUT/htdocs" -name '*.html' -exec sed -i "s#https://debitare-laser-neamt.ro#$URL#g" {} +
  sed -i "s#https://debitare-laser-neamt.ro#$URL#g" "$OUT/htdocs/robots.txt" "$OUT/htdocs/sitemap.xml"
  ! grep -rq "debitare-laser-neamt.ro" --include='*.html' --include='*.xml' --include='*.txt' "$OUT/htdocs" \
    || { echo "some pages still point to debitare-laser-neamt.ro" >&2; exit 1; }
fi

HT="$OUT/htdocs/.htaccess"
if [ "$REDIRECT" = 1 ]; then
  sed -i 's/^#R //' "$HT"
  [ "$(grep -c '^Rewrite' "$HT")" = 7 ] && ! grep -q '^#R' "$HT" \
    || { echo "could not turn on the redirect in .htaccess" >&2; exit 1; }
fi

cd "$OUT"
rm -f ../promix-lc-infinityfree.zip ../promix-lc-infinityfree-actualizare.zip
zip -qr -X ../promix-lc-infinityfree.zip htdocs CITESTE-MA.txt
zip -qr -X ../promix-lc-infinityfree-actualizare.zip htdocs CITESTE-MA.txt -x htdocs/inc/config.php
! unzip -l ../promix-lc-infinityfree-actualizare.zip | grep -q 'inc/config.php' \
  || { echo "the update zip still contains inc/config.php" >&2; exit 1; }
ls -la "$ROOT"/dist/promix-lc-infinityfree*.zip
