<?php
/**
 * Keepux — input validation helpers.
 */

declare(strict_types=1);

final class V {
    public static function str(mixed $v, int $max = 255, int $min = 0, string $err = 'invalid value'): string {
        if (!is_string($v)) json_fail($err);
        $v = trim($v);
        $len = mb_strlen($v);
        if ($len < $min || $len > $max) json_fail($err);
        return $v;
    }
    public static function optStr(mixed $v, int $max = 255): string {
        if (!is_string($v)) return '';
        return mb_substr(trim($v), 0, $max);
    }
    public static function date(mixed $v, string $err = 'invalid date'): ?string {
        if (!is_string($v) || $v === '') return null;
        $d = DateTimeImmutable::createFromFormat('Y-m-d', $v);
        if (!$d || $d->format('Y-m-d') !== $v) json_fail($err);
        return $v;
    }
    public static function money(mixed $v): ?float {
        if ($v === null || $v === '') return null;
        if (is_string($v)) $v = str_replace(',', '', $v);
        if (!is_numeric($v)) return null;
        $f = round((float)$v, 2);
        return $f < 0 ? null : $f;
    }
    public static function currency(mixed $v): string {
        $v = strtoupper(trim((string)$v));
        return preg_match('/^[A-Z]{3}$/', $v) ? $v : 'USD';
    }
    public static function url(mixed $v): string {
        if (!is_string($v) || trim($v) === '') return '';
        $u = trim($v);
        if (!preg_match('#^https?://#i', $u)) $u = 'https://' . $u;
        if (!filter_var($u, FILTER_VALIDATE_URL)) return '';
        return mb_substr($u, 0, 255);
    }
    public static function in(mixed $v, array $allowed, string $default): string {
        return is_string($v) && in_array($v, $allowed, true) ? $v : $default;
    }
    public static function id(mixed $v): int {
        $i = (int)$v;
        if ($i <= 0) json_fail('invalid id');
        return $i;
    }
    public static function body(): array {
        $raw = file_get_contents('php://input') ?: '';
        if (strlen($raw) > 512 * 1024) json_fail('payload too large', 413);
        // support both JSON and form-encoded
        $j = json_decode($raw, true);
        if (is_array($j)) return $j;
        return $_POST;
    }
}
