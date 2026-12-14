<?php
/*
 * Promix LC — settings for PHP hosting (InfinityFree or any Apache + PHP host).
 * Edit this file in the host's File Manager after uploading the site.
 * The web server never shows it: inc/.htaccess blocks direct access.
 */
return [
    // Password for /admin/ (orders and their files). The admin page stays locked until you change it.
    'admin_password' => 'SCHIMBA-MA',

    // Who gets an e-mail for each new order. Leave empty to only use /admin/.
    'notify_email' => '',

    // Outgoing mail. InfinityFree has no PHP mail(), so an external SMTP account is needed
    // (e.g. Gmail: host smtp.gmail.com, port 465, secure 'ssl', user = the Gmail address,
    // password = a Google "App password"). Leave 'host' empty to send no e-mails.
    'smtp' => [
        'host'      => '',
        'port'      => 465,
        'secure'    => 'ssl',      // 'ssl' (port 465), 'tls' (STARTTLS, port 587) or 'none'
        'user'      => '',
        'password'  => '',
        'from'      => '',         // sender address; defaults to 'user'
        'from_name' => 'Promix LC',
    ],
    // Also send the customer an automatic acknowledgement (no price commitment).
    'customer_ack' => true,

    // Uploads. InfinityFree accepts at most 20 MB per form submission and stores files up to 10 MB.
    // tools/build-infinityfree.sh copies these into assets/js/site-config.js (upload.*);
    // if you change them here after uploading, change them there too.
    'max_file_mb'  => 8,
    'max_files'    => 10,
    'max_total_mb' => 18,

    // Orders per visitor IP in the time window.
    'rate_limit_orders' => 6,
    'rate_limit_window_min' => 10,
];
