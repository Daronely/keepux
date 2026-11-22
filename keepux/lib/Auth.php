<?php
/**
 * Keepux — authentication service (Jarvix Account).
 * password_hash/password_verify, session-based, rate limited, CSRF protected.
 */

declare(strict_types=1);

final class Auth {

    /** ensure session + schema ready */
    public static function boot(): void {
        boot_session();
        db_ensure_schema();
    }

    public static function user(): ?array {
        self::boot();
        if (empty($_SESSION['uid'])) return null;
        $u = q_one('SELECT id, email, name, timezone, lang, theme, currency, created_at FROM users WHERE id = ?', [(int)$_SESSION['uid']]);
        if (!$u) { unset($_SESSION['uid']); return null; }
        return $u;
    }

    public static function check(): array {
        $u = self::user();
        if (!$u) json_fail('not authenticated', 401);
        return $u;
    }

    /** for API endpoints — accepts either session (same-site) or no cross-origin token by design */
    public static function checkApi(): array {
        return self::check();
    }

    public static function signup(string $email, string $name, string $password): array {
        $email = strtolower(trim($email));
        $name  = trim($name);
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190) json_fail('invalid email');
        if ($name === '' || mb_strlen($name) > 120) json_fail('invalid name');
        if (strlen($password) < 8)  json_fail('password must be at least 8 characters');
        if (strlen($password) > 200) json_fail('password too long');

        RateLimiter::hit('signup', ...($GLOBALS['CFG']['rate_signup'] ?? [5, 3600]));

        if (q_one('SELECT id FROM users WHERE email = ?', [$email])) json_fail('email already registered', 409);

        $hash = password_hash($password, PASSWORD_DEFAULT);
        $now = now();
        q('INSERT INTO users (email, name, password_hash, created_at, updated_at) VALUES (?,?,?,?,?)',
          [$email, $name, $hash, $now, $now]);
        $uid = last_id();
        self::loginSession($uid);
        Activity::log($uid, 'signup', 'user', $uid, $email);
        return self::user();
    }

    public static function login(string $email, string $password): array {
        RateLimiter::hit('login', ...($GLOBALS['CFG']['rate_login'] ?? [8, 600]));
        $email = strtolower(trim($email));
        $u = q_one('SELECT * FROM users WHERE email = ?', [$email]);
        if (!$u || !password_verify($password, $u['password_hash'])) {
            json_fail('wrong email or password', 401);
        }
        // transparent rehash on algorithm upgrade
        if (password_needs_rehash($u['password_hash'], PASSWORD_DEFAULT)) {
            q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), $u['id']]);
        }
        self::loginSession((int)$u['id']);
        q('UPDATE users SET last_login_at = ? WHERE id = ?', [now(), $u['id']]);
        Activity::log((int)$u['id'], 'login', 'user', (int)$u['id'], $email);
        return self::user();
    }

    private static function loginSession(int $uid): void {
        session_regenerate_id(true);           // prevent session fixation
        $_SESSION['uid'] = $uid;
        $_SESSION['_rot'] = time();
    }

    public static function logout(): void {
        self::boot();
        Activity::log((int)($_SESSION['uid'] ?? 0), 'logout', 'user', (int)($_SESSION['uid'] ?? 0), '');
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $p = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
        }
        session_destroy();
    }

    public static function changePassword(int $uid, string $old, string $new): void {
        $u = q_one('SELECT password_hash FROM users WHERE id = ?', [$uid]);
        if (!$u || !password_verify($old, $u['password_hash'])) json_fail('current password is wrong', 403);
        if (strlen($new) < 8) json_fail('password must be at least 8 characters');
        q('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?',
          [password_hash($new, PASSWORD_DEFAULT), now(), $uid]);
        Activity::log($uid, 'password_change', 'user', $uid, '');
    }
}
