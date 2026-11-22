<?php
/**
 * Keepux — CSRF + rate limiting helpers.
 */

declare(strict_types=1);

final class Csrf {
    public static function token(): string {
        boot_session();
        if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
        return $_SESSION['csrf'];
    }

    public static function verify(?string $token): void {
        boot_session();
        if (empty($_SESSION['csrf']) || !is_string($token) || !hash_equals($_SESSION['csrf'], $token)) {
            json_fail('invalid csrf token', 403);
        }
    }

    /** accept token from X-CSRF-Token header or _csrf field */
    public static function verifyRequest(): void {
        $tok = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['_csrf'] ?? null);
        self::verify(is_string($tok) ? $tok : null);
    }
}

final class RateLimiter {
    /** bucket by name+ip in session table (no extra table needed, good enough for shared hosting) */
    public static function hit(string $name, int $max, int $windowSec): void {
        boot_session();
        $key = 'rl_' . $name . '_' . md5(client_ip());
        $list = $_SESSION[$key] ?? [];
        $now = time();
        $list = array_values(array_filter($list, fn($t) => $t > $now - $windowSec));
        if (count($list) >= $max) {
            json_fail('too many requests — slow down and try again later', 429);
        }
        $list[] = $now;
        $_SESSION[$key] = $list;
    }
}
