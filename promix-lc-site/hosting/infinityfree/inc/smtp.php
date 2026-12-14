<?php
/*
 * Minimal SMTP client (plain-text UTF-8 mail), for hosts without PHP mail() such as InfinityFree.
 * Supports SSL (port 465), STARTTLS (587) and AUTH LOGIN. Throws RuntimeException on failure.
 */

function plc_smtp_send(array $s, string $to, string $subject, string $text, ?string $replyTo = null): void
{
    $host = (string) $s['host'];
    $port = (int) ($s['port'] ?? 465);
    $secure = $s['secure'] ?? 'ssl';
    $user = (string) ($s['user'] ?? '');
    $from = (string) (($s['from'] ?? '') ?: $user);
    $fromName = (string) ($s['from_name'] ?? 'Promix LC');
    foreach ([$to, $from, (string) $replyTo] as $addr) {
        if (preg_match('/[\r\n<>]/', $addr)) throw new RuntimeException('bad address');
    }
    if ($from === '') throw new RuntimeException('no sender address');

    $remote = ($secure === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'peer_name' => $host]]);
    $fp = @stream_socket_client($remote, $errno, $errstr, 10, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) throw new RuntimeException("connect $remote: $errstr");
    stream_set_timeout($fp, 10);

    $read = function () use ($fp): array {
        $lines = '';
        while (($line = fgets($fp, 1024)) !== false) {
            $lines .= $line;
            if (strlen($line) < 4 || $line[3] === ' ') break;
        }
        return [(int) substr($lines, 0, 3), $lines];
    };
    $cmd = function (?string $line, array $ok) use ($fp, $read): string {
        if ($line !== null) fwrite($fp, $line . "\r\n");
        [$code, $resp] = $read();
        if (!in_array($code, $ok, true)) {
            $shown = ($line !== null && stripos($line, 'AUTH') !== 0 && strlen($line) < 200) ? $line : '(command)';
            throw new RuntimeException("SMTP $shown → " . trim($resp));
        }
        return $resp;
    };

    try {
        $cmd(null, [220]);
        $ehloName = preg_replace('/[^A-Za-z0-9.-]/', '', $_SERVER['SERVER_NAME'] ?? 'localhost') ?: 'localhost';
        $cmd('EHLO ' . $ehloName, [250]);
        if ($secure === 'tls') {
            $cmd('STARTTLS', [220]);
            if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT') ? STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT : 0))) {
                throw new RuntimeException('STARTTLS failed');
            }
            $cmd('EHLO ' . $ehloName, [250]);
        }
        if ($user !== '') {
            $cmd('AUTH LOGIN', [334]);
            $cmd(base64_encode($user), [334]);
            $cmd(base64_encode((string) ($s['password'] ?? '')), [235]);
        }
        $cmd('MAIL FROM:<' . $from . '>', [250]);
        $cmd('RCPT TO:<' . $to . '>', [250, 251]);
        $cmd('DATA', [354]);

        $enc = function (string $v): string { return '=?UTF-8?B?' . base64_encode($v) . '?='; };
        $domain = substr(strrchr($from, '@') ?: '@localhost', 1);
        $headers = [
            'Date: ' . date('r'),
            'From: ' . $enc($fromName) . ' <' . $from . '>',
            'To: <' . $to . '>',
            'Subject: ' . $enc($subject),
            'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . $domain . '>',
            'MIME-Version: 1.0',
            'Content-Type: text/plain; charset=UTF-8',
            'Content-Transfer-Encoding: base64',
        ];
        if ($replyTo) $headers[] = 'Reply-To: <' . $replyTo . '>';
        $body = implode("\r\n", $headers) . "\r\n\r\n" . rtrim(chunk_split(base64_encode($text), 76, "\r\n"));
        fwrite($fp, $body . "\r\n.\r\n"); // base64 lines never start with ".", so no dot-stuffing is needed
        $cmd(null, [250]);
        $cmd('QUIT', [221]);
    } finally {
        fclose($fp);
    }
}
