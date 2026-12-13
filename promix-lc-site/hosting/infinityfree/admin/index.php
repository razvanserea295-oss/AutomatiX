<?php
/*
 * /admin/ — order requests received through the site: list, details, file downloads.
 * Password in inc/config.php ('admin_password'); the page stays locked while it is the default.
 */
declare(strict_types=1);
require dirname(__DIR__) . '/inc/lib.php';

date_default_timezone_set('Europe/Bucharest');
$cfg = plc_config();
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
session_name('plc_admin');
session_set_cookie_params(['lifetime' => 0, 'path' => '/admin/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
session_start();
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');

$e = function ($v): string { return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8'); };
$password = (string) ($cfg['admin_password'] ?? '');
$locked = $password === '' || $password === 'SCHIMBA-MA' || strlen($password) < 8;
if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));

function page(string $title, string $body): void
{
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<meta name="robots" content="noindex"><title>' . htmlspecialchars($title) . ' — Promix LC</title>'
        . '<link rel="stylesheet" href="admin.css"></head><body><header><a href="./" class="brand">Promix LC · Comenzi</a>'
        . (!empty($_SESSION['ok']) ? '<form method="post" action="./"><input type="hidden" name="csrf" value="' . htmlspecialchars($_SESSION['csrf']) . '"><button name="logout" value="1">Ieșire</button></form>' : '')
        . '</header><main>' . $body . '</main></body></html>';
    exit;
}

// ---- login / logout ----
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    if (!hash_equals($_SESSION['csrf'], (string) ($_POST['csrf'] ?? ''))) { http_response_code(400); page('Eroare', '<p>Sesiune expirată. <a href="./">Reîncercați</a>.</p>'); }
    if (isset($_POST['logout'])) { $_SESSION = []; session_destroy(); header('Location: ./'); exit; }
    if (!$locked && hash_equals($password, (string) ($_POST['password'] ?? ''))) {
        session_regenerate_id(true);
        $_SESSION['ok'] = true;
        header('Location: ./');
        exit;
    }
    sleep(2); // slows down password guessing
    $_SESSION['err'] = 'Parolă greșită.';
    header('Location: ./');
    exit;
}

if (empty($_SESSION['ok'])) {
    if ($locked) {
        page('Blocat', '<h1>Pagina de administrare este blocată</h1><p>Setați o parolă (minimum 8 caractere) în <code>inc/config.php</code>, la <code>admin_password</code>, apoi reîncărcați pagina.</p>');
    }
    $err = $_SESSION['err'] ?? '';
    unset($_SESSION['err']);
    page('Autentificare', '<h1>Autentificare</h1>' . ($err ? '<p class="err">' . $e($err) . '</p>' : '')
        . '<form method="post" action="./" class="login"><input type="hidden" name="csrf" value="' . $e($_SESSION['csrf']) . '">'
        . '<label>Parolă <input type="password" name="password" autocomplete="current-password" required autofocus></label><button>Intră</button></form>');
}

// ---- data ----
$ordersDir = plc_data_dir() . '/orders';
$load = function (string $n) use ($ordersDir): ?array {
    if (!plc_valid_number($n)) return null;
    $f = $ordersDir . '/' . $n . '/order.json';
    if (!is_file($f)) return null;
    $r = json_decode((string) file_get_contents($f), true);
    return is_array($r) ? $r : null;
};
$money = function ($n): string { return $n === null ? '—' : number_format((float) $n, 2, ',', '.') . ' RON'; };

// ---- file download ----
if (isset($_GET['o'], $_GET['f'])) {
    $r = $load((string) $_GET['o']);
    $i = filter_var($_GET['f'], FILTER_VALIDATE_INT);
    if (!$r || $i === false || !isset($r['files'][$i])) { http_response_code(404); page('Negăsit', '<p>Fișier negăsit.</p>'); }
    $file = $r['files'][$i];
    $path = $ordersDir . '/' . $r['number'] . '/' . $file['stored'];
    if (strpos($file['stored'], '..') !== false || !is_file($path)) { http_response_code(404); page('Negăsit', '<p>Fișier negăsit.</p>'); }
    $name = preg_replace('/[^A-Za-z0-9._-]+/', '_', basename($file['stored']));
    header('Content-Type: application/octet-stream');
    header('Content-Disposition: attachment; filename="' . $name . '"; filename*=UTF-8\'\'' . rawurlencode($file['original']));
    header('Content-Length: ' . filesize($path));
    header('X-Content-Type-Options: nosniff');
    readfile($path);
    exit;
}

// ---- one order ----
if (isset($_GET['o'])) {
    $r = $load((string) $_GET['o']);
    if (!$r) { http_response_code(404); page('Negăsit', '<p>Comandă negăsită. <a href="./">Înapoi</a></p>'); }
    $c = $r['customer'];
    $rows = '';
    foreach ([
        'Firmă' => $c['company'], 'Contact' => $c['contact'], 'E-mail' => '<a href="mailto:' . $e($c['email']) . '">' . $e($c['email']) . '</a>',
        'Telefon' => $c['phone'], 'Țară' => $c['country'], 'CUI / VAT' => $c['vat'] ?: '—', 'Termen dorit' => $c['deliveryDate'] ?: '—',
        'Material furnizat de' => $r['options']['supply'] === 'promix' ? 'Promix LC' : 'client',
        'Debavurare / urgent' => ($r['options']['deburring'] ? 'da' : 'nu') . ' / ' . ($r['options']['urgent'] ? 'da' : 'nu'),
        'Proiect' => $c['project'] ?: '—', 'Finisare' => $c['finishing'] ?: '—', 'Observații' => $c['notes'] ?: '—',
        'Limba' => strtoupper($r['lang']), 'Acord GDPR' => $r['consentAt'] ?? '—',
    ] as $k => $v) {
        $rows .= '<tr><th>' . $e($k) . '</th><td>' . ($k === 'E-mail' ? $v : nl2br($e($v))) . '</td></tr>';
    }
    $bom = '';
    foreach ($r['bom'] as $i => $l) {
        $bom .= '<tr><td>' . ($i + 1) . '</td><td>' . $e($l['name']) . '</td><td>' . $e(plc_material_name($l['material'], 'ro')) . ($l['grade'] ? ' ' . $e($l['grade']) : '')
            . '</td><td>' . $e($l['thickness'] ?? '—') . '</td><td>' . (int) $l['qty']
            . '</td><td>' . (!empty($l['bending']) ? 'da' . (!empty($l['bends']) ? ' (' . $e(plc_bends_text((int) $l['bends'], 'ro')) . ')' : '') : '—')
            . '</td><td>' . $e($l['file'] ?? '—') . '</td></tr>';
    }
    $files = '';
    foreach ($r['files'] as $i => $f) {
        $files .= '<li><a href="?o=' . $e($r['number']) . '&amp;f=' . $i . '">' . $e($f['original']) . '</a> <small>' . number_format($f['size'] / 1024, 1, ',', '.') . ' KB</small></li>';
    }
    page($r['number'], '<p><a href="./">← Toate comenzile</a></p><h1>' . $e($r['number']) . '</h1><p class="muted">Primită ' . $e(date('d.m.Y H:i', strtotime($r['createdAt']))) . ' (ora României)</p>'
        . '<table class="kv">' . $rows . '</table>'
        . '<h2>Repere (BOM)</h2>' . ($bom ? '<table><thead><tr><th>#</th><th>Reper</th><th>Material</th><th>Grosime (mm)</th><th>Buc.</th><th>Îndoire abkant</th><th>Fișier</th></tr></thead><tbody>' . $bom . '</tbody></table>' : '<p>—</p>')
        . '<h2>Fișiere</h2>' . ($files ? '<ul class="files">' . $files . '</ul>' : '<p>—</p>')
        . '<h2>Estimare</h2><p><strong>' . $money($r['clientEstimate']['net'] ?? null) . '</strong> fără TVA</p>'
        . '<p class="note">Calculată în browserul clientului și neverificată de server. Nu este o ofertă: verificați desenele și trimiteți oferta aprobată.</p>');
}

// ---- list ----
$list = is_dir($ordersDir) ? array_values(array_filter(scandir($ordersDir, SCANDIR_SORT_DESCENDING) ?: [], 'plc_valid_number')) : [];
usort($list, function ($a, $b) use ($ordersDir) { return filemtime("$ordersDir/$b") <=> filemtime("$ordersDir/$a"); });
$rows = '';
foreach (array_slice($list, 0, 300) as $n) {
    $r = $load($n);
    if (!$r) continue;
    $c = $r['customer'];
    $rows .= '<tr><td><a href="?o=' . $e($n) . '">' . $e($n) . '</a></td><td>' . $e(date('d.m.Y H:i', strtotime($r['createdAt']))) . '</td><td>' . $e($c['company'])
        . '</td><td>' . $e($c['contact']) . '<br><small>' . $e($c['email']) . ' · ' . $e($c['phone']) . '</small></td><td>' . count($r['bom']) . ' / ' . count($r['files'])
        . '</td><td>' . $money($r['clientEstimate']['net'] ?? null) . '</td></tr>';
}
$missing = plc_setup_problems();
$warn = $missing ? '<p class="err">Lipsesc de pe server: <strong>' . $e(implode(', ', $missing)) . '</strong>. '
    . 'Încărcați-le din arhivă în același loc' . (in_array('.htaccess', $missing, true) ? ' — fără .htaccess din htdocs comenzile nu pot fi trimise' : '') . '.</p>' : '';
page('Comenzi', '<h1>Cereri de comandă</h1>' . $warn . ($rows
    ? '<table><thead><tr><th>Număr</th><th>Primită</th><th>Firmă</th><th>Contact</th><th>Repere / fișiere</th><th>Estimare (browser)</th></tr></thead><tbody>' . $rows . '</tbody></table>'
    : '<p>Nicio cerere încă.</p>'));
