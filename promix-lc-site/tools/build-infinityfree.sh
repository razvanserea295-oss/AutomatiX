#!/usr/bin/env bash
# Builds the upload package for PHP hosting (InfinityFree or any Apache + PHP host):
#
#   tools/build-infinityfree.sh [https://your-address]     → dist/promix-lc-infinityfree.zip
#
# Contents of htdocs/: the static site (public/) + hosting/infinityfree/ (.htaccess, api/order.php,
# admin/, inc/, data/). Upload limits in site-config.js are lowered to what the PHP side accepts.
# With an address, the link-preview tags (og:url, og:image) point to it; without one they are
# left out (they would point to laser.automatix.online).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
URL="${1:-}"; URL="${URL%/}"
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
  sed -i "s#https://laser.automatix.online#$URL#g" "$OUT/htdocs/index.html"
else
  sed -i '/property="og:url"/d; /property="og:image/d; /name="twitter:card"/d' "$OUT/htdocs/index.html"
fi

(cd "$OUT" && rm -f ../promix-lc-infinityfree.zip && zip -qr -X ../promix-lc-infinityfree.zip htdocs CITESTE-MA.txt)
ls -la "$ROOT/dist/promix-lc-infinityfree.zip"
