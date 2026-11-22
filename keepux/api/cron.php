<?php
/**
 * Keepux — cron endpoint (cPanel Cron Job)
 *
 * cPanel:  curl -s "https://keepux.jx3.ir/api/cron.php?k=CRON_SECRET" >/dev/null 2>&1
 * (or:     /usr/local/bin/curl ...) — runs reminder engine + auto-expire + cleanup.
 */

declare(strict_types=1);
require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/../lib/Services.php';

header('Content-Type: application/json; charset=utf-8');

$secret = (string)($_GET['k'] ?? '');
$want = (string)($CFG['cron_secret'] ?? '');
if ($want === '' || $want === 'CHANGE_ME_RANDOM' || !hash_equals($want, $secret)) {
    json_fail('forbidden', 403);
}

db_ensure_schema();

$out = ['ok' => true, 'ran_at' => now()];

/* 1) reminder engine — notifications are dedup'd, safe to re-run */
$out['notifications_made'] = Reminders::runEngine();

/* 2) auto-roll subscription next_billing when it is in the past */
$today = today();
$stale = q_all("SELECT id, next_billing, billing_cycle, custom_days, start_date FROM subscriptions
                WHERE status = 'active' AND next_billing IS NOT NULL AND next_billing < ?", [$today]);
$rolled = 0;
foreach ($stale as $s) {
    $next = Calc::nextBilling((string)$s['start_date'], $s['billing_cycle'], $s['custom_days'] !== null ? (int)$s['custom_days'] : null);
    if ($next && $next > $today) {
        q('UPDATE subscriptions SET next_billing = ?, updated_at = ? WHERE id = ?', [$next, now(), $s['id']]);
        $full = q_one('SELECT * FROM subscriptions WHERE id = ?', [$s['id']]);
        Reminders::createForSubscription($full);
        $rolled++;
    }
}
$out['billing_rolled'] = $rolled;

/* 3) housekeeping: keep 500 most recent notifications per user, delete read ones older than 60 days */
try {
    q("DELETE FROM notifications WHERE is_read = 1 AND created_at < ?", [gmdate('Y-m-d H:i:s', time() - 60 * 86400)]);
    $out['cleanup'] = 'ok';
} catch (Throwable $ex) {
    $out['cleanup'] = 'skip';
}

json_out($out);
