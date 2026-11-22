<?php
/**
 * Keepux — configuration
 * Copy this file to config.php and fill in your values. NEVER commit config.php.
 */

return [
    // 'mysql' for production cPanel, 'sqlite' for local dev / minimal hosts
    'db_driver'  => 'mysql',

    // --- MySQL (cPanel) ---
    'db_host'    => 'localhost',
    'db_name'    => 'cpaneluser_keepux',
    'db_user'    => 'cpaneluser_keepux',
    'db_pass'    => 'CHANGE_ME',
    'db_charset' => 'utf8mb4',

    // --- SQLite (dev fallback) — path outside public html when possible ---
    'sqlite_path' => __DIR__ . '/../keepux_data/keepux.sqlite',

    // App
    'app_url'      => 'https://keepux.jx3.ir',
    'app_name'     => 'Keepux',
    'debug'        => false,          // true only while developing
    'timezone'     => 'Asia/Tehran',
    'session_name' => 'KEEPUXSESSID',
    'domain'       => 'jx3.ir',        // cookie domain shared with resux/jarvixxx

    // Uploads — private storage, ideally outside public_html
    'storage_path' => __DIR__ . '/../keepux_data/files',
    'upload_max_bytes' => 8 * 1024 * 1024,   // 8 MB per file
    'allowed_mimes' => [
        'application/pdf' => 'pdf',
        'image/jpeg'      => 'jpg',
        'image/png'       => 'png',
        'image/webp'      => 'webp',
    ],

    // Cron secret for /api/cron.php  (random string, keep private)
    'cron_secret' => 'CHANGE_ME_RANDOM',

    // Rate limits (requests per window per IP)
    'rate_login'  => [8,  600],    // 8 tries / 10 min
    'rate_signup' => [5,  3600],   // 5 signups / hour
    'rate_api'    => [120, 60],    // generic api calls / minute
];
