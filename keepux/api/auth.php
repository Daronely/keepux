<?php
/**
 * Keepux / Jarvix Account — auth API
 * POST api/auth.php  {action: signup|login|logout|session|update}
 */

declare(strict_types=1);
require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/../lib/Auth.php';
require_once __DIR__ . '/../lib/Csrf.php';
require_once __DIR__ . '/../lib/Validate.php';
require_once __DIR__ . '/../lib/Services.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

/* cross-subdomain use (resux.jx3.ir logs in via keepux.jx3.ir) */
header('Access-Control-Allow-Credentials: true');
header('Vary: Origin');
$origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
$allowOrigin = preg_match('#^https://([a-z0-9-]+\.)?jx3\.ir$#i', $origin)
    || preg_match('#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#i', $origin);
if ($allowOrigin) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }

$in = V::body();
$action = (string)($in['action'] ?? '');

try {
    switch ($action) {
        case 'session':
            Auth::boot();
            $u = Auth::user();
            $csrf = $u ? Csrf::token() : null;
            json_out(['ok' => true, 'user' => $u, 'csrf' => $csrf]);

        case 'signup':
            RateLimiter::hit('signup', ...($CFG['rate_signup'] ?? [5, 3600]));
            $u = Auth::signup(
                V::str($in['email'] ?? '', 190, 3, 'email required'),
                V::str($in['name'] ?? '', 120, 1, 'name required'),
                (string)($in['password'] ?? '')
            );
            json_out(['ok' => true, 'user' => $u, 'csrf' => Csrf::token()]);

        case 'login':
            RateLimiter::hit('login', ...($CFG['rate_login'] ?? [8, 600]));
            $u = Auth::login(
                (string)($in['email'] ?? ''),
                (string)($in['password'] ?? '')
            );
            json_out(['ok' => true, 'user' => $u, 'csrf' => Csrf::token()]);

        case 'logout':
            Csrf::verifyRequest();
            Auth::logout();
            json_out(['ok' => true]);

        case 'update':
            $u = Auth::check();
            Csrf::verifyRequest();
            $name = V::str($in['name'] ?? $u['name'], 120, 1, 'invalid name');
            $lang = V::in($in['lang'] ?? $u['lang'], ['fa', 'en'], $u['lang']);
            $theme = V::in($in['theme'] ?? $u['theme'], ['dark', 'light'], $u['theme']);
            $tz = (string)($in['timezone'] ?? $u['timezone']);
            if (!in_array($tz, DateTimeZone::listIdentifiers(), true)) $tz = 'Asia/Tehran';
            q('UPDATE users SET name=?, lang=?, theme=?, timezone=?, updated_at=? WHERE id=?',
              [$name, $lang, $theme, $tz, now(), $u['id']]);
            Activity::log((int)$u['id'], 'settings_update', 'user', (int)$u['id'], '');
            json_out(['ok' => true, 'user' => Auth::user()]);

        case 'password':
            $u = Auth::check();
            Csrf::verifyRequest();
            Auth::changePassword((int)$u['id'], (string)($in['old_password'] ?? ''), (string)($in['new_password'] ?? ''));
            json_out(['ok' => true]);

        default:
            json_fail('unknown action', 422);
    }
} catch (Throwable $ex) {
    if (IS_DEBUG) throw $ex;
    error_log('keepux auth: ' . $ex->getMessage());
    json_fail('server error', 500);
}
