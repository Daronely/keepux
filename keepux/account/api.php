<?php
/**
 * Jarvix Account — cross-service session bridge for resux.jx3.ir
 *
 * resux calls this endpoint (credentials: include) to know whether the visitor
 * has a Jarvix Account and get a scoped token for publishing.
 *
 * GET  account/api.php?action=status          -> {ok, logged_in, user:{name,email}, lang}
 * POST account/api.php  {action:'scope', service:'resux'}  -> one-time publish token
 * POST account/api.php  {action:'redeem', token}  -> {ok, user}   (server-to-server, not used by resux js)
 */

declare(strict_types=1);
require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/../lib/Auth.php';
require_once __DIR__ . '/../lib/Csrf.php';
require_once __DIR__ . '/../lib/Validate.php';
require_once __DIR__ . '/../lib/Services.php';

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Credentials: true');
header('Vary: Origin');
$origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
if (preg_match('#^https://([a-z0-9-]+\.)?jx3\.ir$#i', $origin)
    || preg_match('#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#i', $origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    exit;
}

try {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET' && ($_GET['action'] ?? '') === 'status') {
        Auth::boot();
        $u = Auth::user();
        json_out([
            'ok' => true,
            'logged_in' => (bool)$u,
            'user' => $u ? ['name' => $u['name'], 'email' => $u['email']] : null,
            'lang' => $u['lang'] ?? null,
        ]);
    }

    $in = V::body();
    $action = (string)($in['action'] ?? '');

    if ($action === 'scope') {
        // issue a 10-minute one-time token tied to this user+service
        $u = Auth::checkApi();
        $service = V::in($in['service'] ?? '', ['resux'], 'resux');
        $token = bin2hex(random_bytes(24));
        q('INSERT INTO settings (user_id, prefs_json, updated_at) VALUES (?,?,?)
           ON CONFLICT(user_id) DO UPDATE SET prefs_json = ?, updated_at = ?',
          [(int)$u['id'], json_encode(['scope_token' => $token, 'scope_service' => $service, 'scope_exp' => time() + 600], JSON_UNESCAPED_UNICODE), now(),
           json_encode(['scope_token' => $token, 'scope_service' => $service, 'scope_exp' => time() + 600], JSON_UNESCAPED_UNICODE), now()]);
        json_out(['ok' => true, 'token' => $token, 'expires_in' => 600]);
    }

    if ($action === 'redeem') {
        $token = (string)($in['token'] ?? '');
        if (!preg_match('/^[a-f0-9]{48}$/', $token)) json_fail('bad token');
        $row = q_one('SELECT user_id, prefs_json FROM settings WHERE prefs_json LIKE ?', ['%"' . $token . '"%']);
        if (!$row) json_fail('token not found', 404);
        $prefs = json_decode((string)$row['prefs_json'], true) ?: [];
        if (($prefs['scope_token'] ?? '') !== $token || ($prefs['scope_exp'] ?? 0) < time()) json_fail('token expired', 403);
        // one-time: clear it
        unset($prefs['scope_token'], $prefs['scope_service'], $prefs['scope_exp']);
        q('UPDATE settings SET prefs_json = ?, updated_at = ? WHERE user_id = ?',
          [json_encode($prefs, JSON_UNESCAPED_UNICODE), now(), $row['user_id']]);
        $u = q_one('SELECT id, email, name FROM users WHERE id = ?', [$row['user_id']]);
        json_out(['ok' => true, 'user' => $u]);
    }

    json_fail('unknown action', 422);
} catch (Throwable $ex) {
    if (IS_DEBUG) throw $ex;
    error_log('jarvix account: ' . $ex->getMessage());
    json_fail('server error', 500);
}
