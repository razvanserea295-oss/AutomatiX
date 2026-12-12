<?php
/*
 * POST /api/order (the root .htaccess rewrites /api/order to this file).
 * Same request and reply format as the Node server, so assets/js/configurator.js works unchanged.
 */
declare(strict_types=1);
require dirname(__DIR__) . '/inc/lib.php';

$wantsJson = strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;

function reply(int $status, array $body): void
{
    global $wantsJson;
    http_response_code($status);
    header('Cache-Control: no-store');
    if ($wantsJson) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($body, JSON_UNESCAPED_UNICODE);
        exit;
    }
    header('Content-Type: text/html; charset=utf-8');
    $msg = !empty($body['ok'])
        ? '<h1>Cerere primită / Request received</h1><p>Număr / Number: <strong>' . htmlspecialchars($body['requestNumber']) . '</strong></p>'
        : '<h1>Cererea nu a putut fi trimisă / Request could not be sent</h1><p>' . htmlspecialchars((string) ($body['error'] ?? 'invalid')) . '</p>';
    echo '<!doctype html><meta charset="utf-8"><title>Promix LC</title><link rel="stylesheet" href="/assets/css/site.css"><main class="plain-page">' . $msg . '<p><a href="/">← Promix LC</a></p></main>';
    exit;
}

$cfg = plc_config();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    reply(405, ['ok' => false, 'error' => 'method']);
}
if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'multipart/form-data') !== 0) reply(415, ['ok' => false, 'error' => 'content_type']);

// Over post_max_size PHP drops the whole body: say "too large" instead of "fields missing".
$postMax = plc_ini_bytes((string) ini_get('post_max_size'));
if ($postMax > 0 && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > $postMax) reply(413, ['ok' => false, 'error' => 'too_large']);

if (plc_rate_limited($_SERVER['REMOTE_ADDR'] ?? '0', (int) $cfg['rate_limit_orders'], 60 * (int) $cfg['rate_limit_window_min'])) {
    reply(429, ['ok' => false, 'error' => 'rate_limited']);
}

// Honeypot: bots fill the hidden "website" field. Pretend success, store nothing.
if (trim((string) ($_POST['website'] ?? '')) !== '') reply(200, ['ok' => true, 'requestNumber' => 'PLC-000000-RCVD']);

[$customer, $errors] = plc_validate_fields($_POST);
[$files, $fileErrors] = plc_validate_files($_FILES['files'] ?? null, (int) $cfg['max_files'], (int) $cfg['max_file_mb'] * 1024 * 1024);
if ($files && array_sum(array_column($files, 'size')) > (int) ($cfg['max_total_mb'] ?? 18) * 1024 * 1024) {
    $files = [];
    $fileErrors[] = ['name' => '*', 'code' => 'too_large'];
}
[$bom, $bomErrors] = plc_validate_bom($_POST['bom'] ?? null, array_column($files, 'original'));
if (!$files && !$bom && $customer['project'] === '') $errors['files'] = 'required';
if ($errors || $fileErrors || $bomErrors) {
    reply(400, ['ok' => false, 'error' => 'validation', 'fields' => (object) $errors, 'files' => $fileErrors, 'bom' => $bomErrors]);
}

$clientEstimate = json_decode((string) ($_POST['client_estimate'] ?? 'null'), true);
$record = [
    'lang' => $customer['lang'],
    'consentAt' => $customer['consent'] ? gmdate('c') : null,
    'customer' => array_diff_key($customer, array_flip(['supply', 'deburring', 'urgent', 'lang', 'consent'])),
    'options' => ['supply' => $customer['supply'], 'deburring' => $customer['deburring'], 'urgent' => $customer['urgent']],
    'bom' => $bom,
    // Computed in the visitor's browser and NOT re-checked here (the Node server re-prices; this host can't).
    'clientEstimate' => [
        'net' => is_array($clientEstimate) && is_numeric($clientEstimate['net'] ?? null) ? (float) $clientEstimate['net'] : null,
        'status' => is_array($clientEstimate) && is_string($clientEstimate['status'] ?? null) ? substr($clientEstimate['status'], 0, 20) : null,
        'source' => 'browser',
    ],
    'userAgent' => substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 200),
];

try {
    $saved = plc_save_order($record, $files);
} catch (Throwable $e) {
    error_log('[order] save failed: ' . $e->getMessage());
    reply(500, ['ok' => false, 'error' => 'storage']);
}

plc_send_emails($saved);
reply(200, ['ok' => true, 'requestNumber' => $saved['number']]);
