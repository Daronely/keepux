<?php
/**
 * Keepux — bootstrap: config load, error handling, autoload, session, DB.
 * Every entrypoint (index.php, api/*.php, account/*.php, cron) requires this file first.
 */

declare(strict_types=1);

/* ---------- config ---------- */
$cfgFile = dirname(__DIR__) . '/config.php';
if (!is_file($cfgFile)) { $cfgFile = dirname(__DIR__) . '/config.example.php'; }
$CFG = require $cfgFile;

define('KEEPUX_START', microtime(true));
define('APP_URL',  rtrim((string)($CFG['app_url'] ?? ''), '/'));
define('STORAGE_PATH', (string)($CFG['storage_path'] ?? __DIR__ . '/../keepux_data/files'));
define('IS_DEBUG', (bool)($CFG['debug'] ?? false));

date_default_timezone_set((string)($CFG['timezone'] ?? 'UTC'));

/* ---------- error handling ---------- */
if (IS_DEBUG) {
    ini_set('display_errors', '1');
    error_reporting(E_ALL);
} else {
    ini_set('display_errors', '0');
    error_reporting(E_ALL & ~E_DEPRECATED & ~E_NOTICE);
}

/* helper: JSON response and exit */
function json_out(array $payload, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function json_fail(string $msg, int $status = 400, array $extra = []): never {
    json_out(array_merge(['ok' => false, 'error' => $msg], $extra), $status);
}

/* ---------- autoload (psr-4-ish, flat) ---------- */
spl_autoload_register(function (string $class): void {
    foreach ([__DIR__ . '/' . $class . '.php', __DIR__ . '/' . str_replace('\\', '/', $class) . '.php'] as $file) {
        if (is_file($file)) { require $file; return; }
    }
});

/* ---------- helpers ---------- */
function e(?string $s): string {
    return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function client_ip(): string {
    foreach (['HTTP_CF_CONNECTING_IP', 'HTTP_X_FORWARDED_FOR', 'HTTP_X_REAL_IP', 'REMOTE_ADDR'] as $h) {
        if (!empty($_SERVER[$h])) {
            $v = trim(explode(',', (string)$_SERVER[$h])[0]);
            if (filter_var($v, FILTER_VALIDATE_IP)) return $v;
        }
    }
    return '0.0.0.0';
}

function now(): string { return gmdate('Y-m-d H:i:s'); }
function today(): string { return gmdate('Y-m-d'); }

/* ---------- session (lazy) ---------- */
function boot_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $cfg = $GLOBALS['CFG'] ?? [];
    $name = (string)($cfg['session_name'] ?? 'KEEPUXSESSID');
    session_name($name);
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'domain'   => (string)($cfg['domain'] ?? ''),
        'secure'   => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
    // harden: rotate id periodically
    if (!isset($_SESSION['_rot'])) $_SESSION['_rot'] = time();
    if (time() - (int)$_SESSION['_rot'] > 1800) {
        session_regenerate_id(true);
        $_SESSION['_rot'] = time();
    }
}

/* ---------- database ---------- */
function db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;
    global $CFG;
    try {
        if (($CFG['db_driver'] ?? 'mysql') === 'sqlite') {
            $path = (string)$CFG['sqlite_path'];
            $dir = dirname($path);
            if (!is_dir($dir)) @mkdir($dir, 0750, true);
            $pdo = new PDO('sqlite:' . $path, null, null, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_STRINGIFY_FETCHES => false,
            ]);
            $pdo->exec('PRAGMA journal_mode = WAL');
            $pdo->exec('PRAGMA foreign_keys = ON');
            $pdo->exec('PRAGMA busy_timeout = 4000');
        } else {
            $dsn = sprintf('mysql:host=%s;dbname=%s;charset=%s',
                $CFG['db_host'], $CFG['db_name'], $CFG['db_charset'] ?? 'utf8mb4');
            $pdo = new PDO($dsn, $CFG['db_user'], $CFG['db_pass'], [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
        }
    } catch (Throwable $ex) {
        if (IS_DEBUG) throw $ex;
        error_log('keepux db error: ' . $ex->getMessage());
        json_fail('database unavailable', 500);
    }
    db_ensure_schema();
    $schemaReady = true;
    return $pdo;
}

/** generic prepared run */
function q(string $sql, array $params = []): PDOStatement {
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st;
}
function q_one(string $sql, array $params = []): ?array {
    $r = q($sql, $params)->fetch();
    return $r === false ? null : $r;
}
function q_all(string $sql, array $params = []): array {
    return q($sql, $params)->fetchAll();
}
function last_id(): int { return (int)db()->lastInsertId(); }

/** schema-ready boot (creates tables once if missing; called by db() after connect) */
function db_ensure_schema(): void {
    static $done = false;
    if ($done) return;
    $done = true;   // set first: db()->exec() below never re-enters schema creation
    $flag = STORAGE_PATH . '/.schema_ok';
    if (is_file($flag)) return;
    $drv = $GLOBALS['CFG']['db_driver'] ?? 'mysql';
    $sqlFile = $drv === 'sqlite' ? '/../schema/keepux_sqlite.sql' : '/../schema/keepux.sql';
    $sql = file_get_contents(__DIR__ . $sqlFile);
    if ($sql === false) return;
    db()->exec($sql);
    @mkdir(dirname($flag), 0750, true);
    @touch($flag);
}
