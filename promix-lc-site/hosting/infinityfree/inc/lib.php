<?php
/*
 * Order handling for PHP hosting: the same rules as lib/validate.mjs and lib/store.mjs
 * of the Node server (fields, file signatures, BOM, storage), in PHP 7.4+.
 *
 * One difference: this version does not re-price the order on the server. It stores the
 * browser's estimate, marked as such. Every quotation is checked by a person anyway.
 */

const PLC_ALLOWED_EXT = ['dxf', 'dwg', 'step', 'stp', 'pdf', 'ai', 'svg', 'zip'];
const PLC_MATERIALS = ['carbon_steel', 'stainless_steel', 'aluminium', 'other'];
const PLC_SUPPLY = ['client', 'promix'];
const PLC_UNITS = ['mm', 'cm', 'm', 'in', 'ft'];

function plc_config(): array
{
    static $cfg = null;
    if ($cfg === null) $cfg = require __DIR__ . '/config.php';
    return $cfg;
}

function plc_data_dir(): string
{
    $dir = dirname(__DIR__) . '/data';
    plc_protect_dir($dir, 'Orders and customer files: never served directly (only through /admin/ after login).');
    return $dir;
}

/**
 * Re-creates a folder's "deny all" .htaccess if it did not survive the upload
 * (some upload tools skip files whose names start with a dot).
 */
function plc_protect_dir(string $dir, string $why): void
{
    if (is_file("$dir/.htaccess")) return;
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    @file_put_contents("$dir/.htaccess", "# $why\n<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n"
        . "<IfModule !mod_authz_core.c>\n  Order allow,deny\n  Deny from all\n</IfModule>\n");
    if (!is_file("$dir/index.html")) @file_put_contents("$dir/index.html", '');
}

/** Upload problems the admin page warns about: .htaccess files that are missing on the server. */
function plc_setup_problems(): array
{
    $root = dirname(__DIR__);
    plc_protect_dir(__DIR__, 'Settings and code: never served directly.');
    plc_data_dir();
    $missing = [];
    foreach (['.htaccess', 'inc/.htaccess', 'data/.htaccess'] as $f) {
        if (!is_file("$root/$f")) $missing[] = $f;
    }
    return $missing;
}

/** Trim, drop control characters (keep newlines/tabs in long texts), cut to $max characters. */
function plc_clean($v, int $max, bool $multiline = false): string
{
    $s = is_string($v) ? trim($v) : '';
    $s = preg_replace($multiline ? '/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u' : '/[\x00-\x1F\x7F]/u', '', $s) ?? '';
    return mb_substr($s, 0, $max, 'UTF-8');
}

function plc_len(string $s): int
{
    return mb_strlen($s, 'UTF-8');
}

/** Customer / order fields. Returns [data, errors]. */
function plc_validate_fields(array $p): array
{
    $errors = [];
    $get = function (string $k, int $max, bool $required = false, bool $multiline = false) use ($p, &$errors) {
        $raw = isset($p[$k]) && is_string($p[$k]) ? trim($p[$k]) : '';
        if ($required && $raw === '') $errors[$k] = 'required';
        elseif (plc_len($raw) > $max) $errors[$k] = 'too_long';
        return plc_clean($raw, $max, $multiline);
    };
    $d = [
        'company' => $get('company', 160, true),
        'contact' => $get('contact', 120, true),
        'email' => $get('email', 160, true),
        'phone' => $get('phone', 40, true),
        'country' => $get('country', 80, true),
        'vat' => $get('vat', 40),
        'project' => $get('project', 4000, false, true),
        'finishing' => $get('finishing', 2000, false, true),
        'notes' => $get('notes', 4000, false, true),
        'deliveryDate' => $get('delivery_date', 10),
        'supply' => $get('supply', 10) ?: 'client',
        'deburring' => ($p['deburring'] ?? '') === '1',
        'urgent' => ($p['urgent'] ?? '') === '1',
        'lang' => ($p['lang'] ?? '') === 'en' ? 'en' : 'ro',
        'consent' => ($p['consent'] ?? '') === '1',
    ];
    $emailRe = '/^[^\s@<>()\[\]\\\\,;:"]+@[^\s@<>()\[\]\\\\,;:"]+\.[^\s@<>()\[\]\\\\,;:"]{2,}$/u';
    if ($d['email'] !== '' && !isset($errors['email']) && !preg_match($emailRe, $d['email'])) $errors['email'] = 'invalid';
    if ($d['phone'] !== '' && !isset($errors['phone']) && !preg_match('/^[+()0-9 .\-\/]{6,25}$/', $d['phone'])) $errors['phone'] = 'invalid';
    if (!in_array($d['supply'], PLC_SUPPLY, true)) $errors['supply'] = 'invalid';
    if ($d['vat'] !== '' && !preg_match('/^[A-Za-z0-9 .\-]{2,40}$/', $d['vat'])) $errors['vat'] = 'invalid';
    if ($d['deliveryDate'] !== '') {
        $dt = DateTime::createFromFormat('!Y-m-d', $d['deliveryDate'], new DateTimeZone('UTC'));
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $d['deliveryDate']) || !$dt || $dt->format('Y-m-d') !== $d['deliveryDate']) {
            $errors['delivery_date'] = 'invalid';
        } elseif ($dt < new DateTime('today', new DateTimeZone('UTC'))) {
            $errors['delivery_date'] = 'past';
        }
    }
    if (!$d['consent']) $errors['consent'] = 'required';
    return [$d, $errors];
}

/** Safe file name for storage: ASCII, keeps the extension. */
function plc_safe_name(string $name): string
{
    $base = basename(str_replace('\\', '/', $name));
    if (function_exists('iconv')) {
        $t = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $base);
        if ($t !== false && $t !== '') $base = $t;
    }
    $dot = strrpos($base, '.');
    $ext = $dot === false ? '' : strtolower(substr($base, $dot));
    $stem = $dot === false ? $base : substr($base, 0, $dot);
    $stem = substr(ltrim(preg_replace('/[^A-Za-z0-9._-]+/', '_', $stem), '._'), 0, 80);
    return ($stem === '' ? 'file' : $stem) . preg_replace('/[^a-z0-9.]/', '', $ext);
}

function plc_starts(string $buf, string $sig): bool
{
    return strncmp($buf, $sig, strlen($sig)) === 0;
}

/** Known-dangerous signatures, rejected whatever the extension. */
function plc_looks_executable(string $buf): bool
{
    foreach (["MZ", "\x7fELF", "\xcf\xfa\xed\xfe", "\xfe\xed\xfa\xce", "\xca\xfe\xba\xbe", "#!"] as $sig) {
        if (plc_starts($buf, $sig)) return true;
    }
    return false;
}

/** Content check per extension: null when OK, else an error code. */
function plc_check_signature(string $ext, string $buf): ?string
{
    if ($buf === '') return 'empty';
    if (plc_looks_executable($buf)) return 'executable';
    $head = substr($buf, 0, 2048);
    switch ($ext) {
        case 'pdf': return plc_starts($head, '%PDF-') ? null : 'signature';
        case 'ai': return plc_starts($head, '%PDF-') || plc_starts($head, '%!PS') ? null : 'signature';
        case 'zip': return plc_starts($buf, "PK\x03\x04") || plc_starts($buf, "PK\x05\x06") ? null : 'signature';
        case 'dwg': return preg_match('/^AC10\d\d/', $head) ? null : 'signature';
        case 'step':
        case 'stp': return preg_match('/^\s*ISO-10303-21/', $head) ? null : 'signature';
        case 'svg': return preg_match('/<svg[\s>]/i', substr($buf, 0, 8192)) && strpos($head, "\0") === false ? null : 'signature';
        case 'dxf':
            if (plc_starts($head, 'AutoCAD Binary DXF')) return null;
            return preg_match('/^\s*0\s*\r?\n\s*(SECTION|EOF)/', $head) || preg_match('/\n\s*0\s*\r?\n\s*SECTION/', $head) ? null : 'signature';
        default: return 'extension';
    }
}

/** Uploaded files from $_FILES['files'] (multiple). Returns [files, errors]. */
function plc_validate_files(?array $up, int $maxFiles, int $maxBytes): array
{
    $files = [];
    $errors = [];
    if (!$up || !isset($up['name']) || !is_array($up['name'])) return [$files, $errors];
    $n = count($up['name']);
    $real = [];
    for ($i = 0; $i < $n; $i++) {
        if (($up['error'][$i] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) continue;
        $real[] = $i;
    }
    if (count($real) > $maxFiles) return [[], [['name' => '*', 'code' => 'too_many']]];
    $seen = [];
    foreach ($real as $i) {
        $original = mb_substr((string) $up['name'][$i], 0, 200, 'UTF-8');
        $err = $up['error'][$i];
        if ($err === UPLOAD_ERR_INI_SIZE || $err === UPLOAD_ERR_FORM_SIZE) { $errors[] = ['name' => $original, 'code' => 'too_large']; continue; }
        if ($err !== UPLOAD_ERR_OK || !is_uploaded_file($up['tmp_name'][$i])) { $errors[] = ['name' => $original, 'code' => 'upload']; continue; }
        $ext = strtolower(pathinfo($original, PATHINFO_EXTENSION));
        if (!in_array($ext, PLC_ALLOWED_EXT, true)) { $errors[] = ['name' => $original, 'code' => 'extension']; continue; }
        $size = (int) $up['size'][$i];
        if ($size > $maxBytes) { $errors[] = ['name' => $original, 'code' => 'too_large']; continue; }
        $buf = (string) file_get_contents($up['tmp_name'][$i]);
        $sig = plc_check_signature($ext, $buf);
        if ($sig !== null) { $errors[] = ['name' => $original, 'code' => $sig]; continue; }
        $safe = plc_safe_name($original);
        for ($k = 2; isset($seen[strtolower($safe)]); $k++) {
            $safe = preg_replace('/(\.[a-z0-9]+)?$/', '-' . $k . '$1', plc_safe_name($original), 1);
        }
        $seen[strtolower($safe)] = true;
        $files[] = ['original' => $original, 'safe' => $safe, 'tmp' => $up['tmp_name'][$i], 'size' => strlen($buf), 'sha256' => hash('sha256', $buf)];
    }
    return [$files, $errors];
}

/** BOM JSON from the configurator; lines reference uploaded files by original name. */
function plc_validate_bom($raw, array $fileNames): array
{
    if ($raw === null || $raw === '') return [[], []];
    $arr = json_decode((string) $raw, true);
    if (!is_array($arr) || ($arr !== [] && array_keys($arr) !== range(0, count($arr) - 1))) return [[], ['bom_json']];
    if (count($arr) > 200) return [[], ['bom_too_long']];
    $names = array_flip($fileNames);
    $lines = [];
    $errors = [];
    foreach ($arr as $i => $l) {
        if (!is_array($l)) { $errors[] = "line_{$i}_json"; continue; }
        $material = in_array($l['material'] ?? null, PLC_MATERIALS, true) ? $l['material'] : null;
        $th = $l['thickness'] ?? null;
        $thickness = ($th === null || $th === '') ? null : (is_numeric($th) ? (float) $th : NAN);
        $qty = $l['qty'] ?? null;
        $file = isset($l['file']) && is_string($l['file']) ? mb_substr($l['file'], 0, 200, 'UTF-8') : null;
        if (!$material) $errors[] = "line_{$i}_material";
        if ($thickness !== null && !($thickness > 0 && $thickness <= 100)) $errors[] = "line_{$i}_thickness";
        if (!is_int($qty) && !(is_string($qty) && ctype_digit($qty))) $errors[] = "line_{$i}_qty";
        elseif ((int) $qty < 1 || (int) $qty > 100000) $errors[] = "line_{$i}_qty";
        if ($file !== null && !isset($names[$file])) $errors[] = "line_{$i}_file";
        $bending = ($l['bending'] ?? false) === true;
        $b = $l['bends'] ?? null;
        $bends = null;
        if ($bending && $b !== null && $b !== '') {
            // Same rule as lib/validate.mjs: a JSON whole number or a digits-only string, 1–50.
            $v = null;
            if (is_int($b)) $v = $b;
            elseif (is_float($b) && floor($b) == $b && $b >= 1 && $b <= 50) $v = (int) $b; // range first: big floats don't cast cleanly
            elseif (is_string($b) && ctype_digit($b)) $v = (int) $b;                      // saturates at PHP_INT_MAX, then fails the range
            if ($v !== null && $v >= 1 && $v <= 50) $bends = $v;
            else $errors[] = "line_{$i}_bends";
        }
        $lines[] = [
            'id' => mb_substr((string) ($l['id'] ?? $i), 0, 40, 'UTF-8'),
            'name' => plc_clean($l['name'] ?? '', 120) ?: ($file ?: 'Poz. ' . ($i + 1)),
            'file' => $file,
            'material' => $material,
            'grade' => plc_clean($l['grade'] ?? '', 60),
            'thickness' => is_float($thickness) && is_nan($thickness) ? null : $thickness,
            'qty' => (int) $qty,
            'units' => in_array($l['units'] ?? null, PLC_UNITS, true) ? $l['units'] : null,
            'bending' => $bending, // press brake bending requested (quoted manually)
            'bends' => $bends,     // bends per piece, if given
        ];
    }
    return [$lines, $errors];
}

function plc_order_number(): string
{
    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
    $rnd = '';
    for ($i = 0; $i < 5; $i++) $rnd .= $alphabet[random_int(0, strlen($alphabet) - 1)];
    return 'PLC-' . gmdate('ymd') . '-' . $rnd;
}

function plc_valid_number(string $n): bool
{
    return (bool) preg_match('/^PLC-\d{6}-[A-HJ-NP-Z2-9]{5}$/', $n);
}

/** Stores order.json + files/ under data/orders/<number>/. Returns the full record. */
function plc_save_order(array $record, array $files): array
{
    $ordersDir = plc_data_dir() . '/orders';
    if (!is_dir($ordersDir) && !mkdir($ordersDir, 0700, true) && !is_dir($ordersDir)) throw new RuntimeException('mkdir orders');
    $dir = null;
    for ($attempt = 0; $attempt < 10; $attempt++) {
        $number = plc_order_number();
        if (@mkdir($ordersDir . '/' . $number, 0700)) { $dir = $ordersDir . '/' . $number; break; }
    }
    if ($dir === null) throw new RuntimeException('mkdir order');
    mkdir($dir . '/files', 0700);
    $stored = [];
    foreach ($files as $f) {
        $target = $dir . '/files/' . $f['safe'];
        if (!move_uploaded_file($f['tmp'], $target)) throw new RuntimeException('store file');
        @chmod($target, 0600);
        $stored[] = ['original' => $f['original'], 'stored' => 'files/' . $f['safe'], 'size' => $f['size'], 'sha256' => $f['sha256']];
    }
    $full = ['number' => $number, 'createdAt' => gmdate('c'), 'status' => 'new_request'] + $record + ['files' => $stored];
    file_put_contents($dir . '/order.json', json_encode($full, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX);
    @chmod($dir . '/order.json', 0600);
    return $full;
}

/** Simple per-IP limit, kept in data/rate/. True when the visitor is over the limit. */
function plc_rate_limited(string $ip, int $max, int $windowSec): bool
{
    $dir = plc_data_dir() . '/rate';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    $file = $dir . '/' . hash('sha256', 'plc|' . $ip) . '.json';
    $fh = @fopen($file, 'c+');
    if (!$fh) return false;
    flock($fh, LOCK_EX);
    $now = time();
    $hits = json_decode((string) stream_get_contents($fh), true);
    $hits = array_values(array_filter(is_array($hits) ? $hits : [], function ($t) use ($now, $windowSec) { return is_int($t) && $t > $now - $windowSec; }));
    $limited = count($hits) >= $max;
    if (!$limited) $hits[] = $now;
    ftruncate($fh, 0);
    rewind($fh);
    fwrite($fh, json_encode($hits));
    flock($fh, LOCK_UN);
    fclose($fh);
    return $limited;
}

/** php.ini sizes like "10M" in bytes. */
function plc_ini_bytes(string $v): int
{
    $v = trim($v);
    if ($v === '') return 0;
    $n = (int) $v;
    switch (strtolower(substr($v, -1))) {
        case 'g': return $n * 1024 * 1024 * 1024;
        case 'm': return $n * 1024 * 1024;
        case 'k': return $n * 1024;
        default: return $n;
    }
}

function plc_material_name(?string $m, string $lang): string
{
    $names = [
        'ro' => ['carbon_steel' => 'Oțel carbon', 'stainless_steel' => 'Oțel inoxidabil', 'aluminium' => 'Aluminiu', 'other' => 'Alt material'],
        'en' => ['carbon_steel' => 'Carbon steel', 'stainless_steel' => 'Stainless steel', 'aluminium' => 'Aluminium', 'other' => 'Other material'],
    ];
    return $names[$lang][$m] ?? (string) $m;
}

/** "1 îndoire/buc", "3 îndoiri/buc", "20 de îndoiri/buc"; EN "1 bend/pc", "3 bends/pc" (same as lib/mailer.mjs). */
function plc_bends_text(int $n, string $lang): string
{
    if ($lang === 'en') return $n . ' ' . ($n === 1 ? 'bend' : 'bends') . '/pc';
    return $n . ' ' . ($n === 1 ? 'îndoire' : ($n >= 20 ? 'de ' : '') . 'îndoiri') . '/buc';
}

function plc_bom_text(array $r, string $lang): string
{
    $out = [];
    foreach ($r['bom'] as $i => $l) {
        $out[] = ($i + 1) . '. ' . $l['name'] . ' — ' . plc_material_name($l['material'], $lang) . ($l['grade'] ? ' ' . $l['grade'] : '')
            . ', ' . ($l['thickness'] ?? '?') . ' mm × ' . $l['qty']
            . (!empty($l['bending']) ? ($lang === 'en'
                ? ' + press brake bending' . (!empty($l['bends']) ? ' (' . plc_bends_text((int) $l['bends'], 'en') . ')' : '') . ', quoted separately'
                : ' + îndoire pe abkant' . (!empty($l['bends']) ? ' (' . plc_bends_text((int) $l['bends'], 'ro') . ')' : '') . ', ofertată separat') : '');
    }
    return implode("\n", $out);
}

/** Staff notification + customer acknowledgement, if SMTP is configured. Never throws. */
function plc_send_emails(array $r): void
{
    $cfg = plc_config();
    $smtp = $cfg['smtp'] ?? [];
    if (empty($smtp['host'])) return;
    require_once __DIR__ . '/smtp.php';
    $c = $r['customer'];
    $net = $r['clientEstimate']['net'] ?? null;
    $log = function (string $what, Throwable $e) {
        @file_put_contents(plc_data_dir() . '/mail-errors.log', gmdate('c') . " $what: " . $e->getMessage() . "\n", FILE_APPEND | LOCK_EX);
    };
    if (!empty($cfg['notify_email'])) {
        $text = implode("\n", [
            'Cerere nouă de comandă: ' . $r['number'], '',
            'Firmă: ' . $c['company'], 'Contact: ' . $c['contact'], 'E-mail: ' . $c['email'], 'Telefon: ' . $c['phone'], 'Țară: ' . $c['country'], 'CUI/VAT: ' . ($c['vat'] ?: '-'),
            'Material furnizat de: ' . ($r['options']['supply'] === 'promix' ? 'Promix LC' : 'client'),
            'Debavurare: ' . ($r['options']['deburring'] ? 'da' : 'nu') . ' · Urgent: ' . ($r['options']['urgent'] ? 'da' : 'nu'),
            'Termen dorit: ' . ($c['deliveryDate'] ?: '-'), '',
            'Proiect: ' . ($c['project'] ?: '-'), 'Finisare: ' . ($c['finishing'] ?: '-'), 'Observații: ' . ($c['notes'] ?: '-'), '',
            'BOM:', plc_bom_text($r, 'ro'), '',
            'Estimare afișată clientului în browser (neverificată de server): ' . ($net !== null ? number_format((float) $net, 2, '.', '') . ' RON fără TVA' : '-'),
            'Fișiere: ' . count($r['files']) . ' — le descărcați din pagina /admin/ a site-ului.', '',
            'IMPORTANT: estimarea nu este o ofertă. Verificați desenele și trimiteți oferta aprobată.',
        ]);
        try {
            plc_smtp_send($smtp, $cfg['notify_email'], '[Promix LC] Cerere ' . $r['number'] . ' — ' . $c['company'], $text, $c['email']);
        } catch (Throwable $e) { $log('staff', $e); }
    }
    if (!empty($cfg['customer_ack'])) {
        $en = $r['lang'] === 'en';
        $items = count($r['bom']) ?: count($r['files']);
        $text = implode("\n", $en ? [
            'Hello ' . $c['contact'] . ',', '',
            'Thank you — we have received your order request ' . $r['number'] . ' (' . $items . ' item(s), ' . count($r['files']) . ' file(s)).',
            'A Promix LC specialist will review the drawings and send you a confirmed quotation. The price shown on the website is an automatic estimate and is not binding until confirmed.',
            '', plc_bom_text($r, 'en'), '', 'Kind regards,', 'Promix LC — Laser Cutting',
        ] : [
            'Bună ziua ' . $c['contact'] . ',', '',
            'Vă mulțumim — am primit cererea dumneavoastră ' . $r['number'] . ' (' . $items . ' poziții, ' . count($r['files']) . ' fișiere).',
            'Un specialist Promix LC va analiza desenele și vă va trimite oferta confirmată. Prețul afișat pe site este o estimare automată și nu este angajant până la confirmare.',
            '', plc_bom_text($r, 'ro'), '', 'Cu stimă,', 'Promix LC — Laser Cutting',
        ]);
        try {
            plc_smtp_send($smtp, $c['email'], $en ? 'Promix LC — request ' . $r['number'] . ' received' : 'Promix LC — cererea ' . $r['number'] . ' a fost primită', $text);
        } catch (Throwable $e) { $log('customer', $e); }
    }
}
