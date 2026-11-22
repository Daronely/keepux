<?php
/**
 * Keepux — dashboard + insights API
 * POST api/dashboard.php {action: summary}
 *
 * All money math groups by currency — currencies are never mixed.
 */

declare(strict_types=1);
require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/../lib/Auth.php';
require_once __DIR__ . '/../lib/Csrf.php';
require_once __DIR__ . '/../lib/Validate.php';
require_once __DIR__ . '/../lib/Services.php';

header('Content-Type: application/json; charset=utf-8');

$in = V::body();
$action = (string)($in['action'] ?? 'summary');
$me = Auth::checkApi();
$uid = (int)$me['id'];

try {
    if ($action === 'summary') {
        Reminders::runEngine();   // keep reminders fresh on each dashboard visit

        $today = today();

        /* ---- assets ---- */
        $assets = q_all('SELECT * FROM assets WHERE user_id = ?', [$uid]);
        $assetCount = count($assets);
        $assetValue = Calc::sumByCurrency($assets, 'purchase_price');
        $repairRows = q_all('SELECT cost, currency FROM repairs WHERE user_id = ?', [$uid]);
        $repairTotal = Calc::sumByCurrency($repairRows, 'cost');

        $warranty = ['active' => 0, 'expiring' => 0, 'expired' => 0, 'none' => 0];
        foreach ($assets as $a) $warranty[Calc::warrantyStatus($a['warranty_start'], $a['warranty_end'], $today)]++;

        /* ---- subscriptions ---- */
        $subs = q_all('SELECT * FROM subscriptions WHERE user_id = ?', [$uid]);
        $activeSubs = array_values(array_filter($subs, fn($s) => $s['status'] === 'active'));
        $monthlyByCur = [];
        $yearlyByCur = [];
        foreach ($activeSubs as $s) {
            $m = Calc::monthlyCost((float)$s['price'], $s['billing_cycle'], $s['custom_days'] !== null ? (int)$s['custom_days'] : null);
            $c = strtoupper($s['currency']);
            $monthlyByCur[$c] = ($monthlyByCur[$c] ?? 0) + $m;
        }
        foreach ($monthlyByCur as $c => $v) $yearlyByCur[$c] = $v * 12;

        /* ---- upcoming events (next 60 days) ---- */
        $plus60 = gmdate('Y-m-d', time() + 60 * 86400);
        $upcomingRenewals = q_all(
            "SELECT id, name, price, currency, next_billing FROM subscriptions
             WHERE user_id = ? AND status = 'active' AND next_billing IS NOT NULL
               AND next_billing >= ? AND next_billing <= ?
             ORDER BY next_billing ASC LIMIT 10", [$uid, $today, $plus60]);

        $upcomingWarranties = q_all(
            "SELECT id, name, warranty_end FROM assets
             WHERE user_id = ? AND warranty_end IS NOT NULL
               AND warranty_end >= ? AND warranty_end <= ?
             ORDER BY warranty_end ASC LIMIT 10", [$uid, $today, $plus60]);

        /* ---- spending by category (subscriptions, monthly equivalent per currency) ---- */
        $spendByCat = [];
        foreach ($activeSubs as $s) {
            $cat = $s['category'];
            $m = Calc::monthlyCost((float)$s['price'], $s['billing_cycle'], $s['custom_days'] !== null ? (int)$s['custom_days'] : null);
            $c = strtoupper($s['currency']);
            $spendByCat[$cat][$c] = ($spendByCat[$cat][$c] ?? 0) + $m;
        }

        /* ---- asset value by category ---- */
        $assetByCat = [];
        foreach ($assets as $a) {
            if ($a['purchase_price'] === null) continue;
            $cat = $a['category'];
            $c = strtoupper($a['currency']);
            $assetByCat[$cat][$c] = ($assetByCat[$cat][$c] ?? 0) + (float)$a['purchase_price'];
        }

        /* ---- price changes (recent) ---- */
        $priceChanges = q_all(
            'SELECT pc.*, s.name AS sub_name FROM price_changes pc
             JOIN subscriptions s ON s.id = pc.subscription_id
             WHERE pc.user_id = ? ORDER BY pc.changed_at DESC LIMIT 8', [$uid]);

        /* ---- true cost of ownership (per asset: purchase + repairs) ---- */
        $tco = [];
        foreach ($assets as $a) {
            $tco[$a['id']] = ['name' => $a['name'], 'cur' => strtoupper($a['currency']), 'purchase' => (float)$a['purchase_price'], 'repairs' => 0.0];
        }
        foreach (q_all('SELECT asset_id, cost, currency FROM repairs WHERE user_id = ?', [$uid]) as $r) {
            if (isset($tco[$r['asset_id']])) $tco[$r['asset_id']]['repairs'] += (float)$r['cost'];
        }

        /* ---- activity + notifications ---- */
        $activity = Activity::recent($uid, 10);
        $notifs = q_all('SELECT n.*, r.event_date FROM notifications n LEFT JOIN reminders r ON r.id = n.reminder_id WHERE n.user_id = ? AND n.is_read = 0 ORDER BY n.id DESC LIMIT 10', [$uid]);

        json_out([
            'ok' => true,
            'summary' => [
                'asset_count'   => $assetCount,
                'asset_value'   => $assetValue,
                'repair_total'  => $repairTotal,
                'active_subs'   => count($activeSubs),
                'monthly_cost'  => array_map(fn($v) => round($v, 2), $monthlyByCur),
                'yearly_cost'   => array_map(fn($v) => round($v, 2), $yearlyByCur),
                'warranty'      => $warranty,
                'upcoming_renewals'   => $upcomingRenewals,
                'upcoming_warranties' => $upcomingWarranties,
                'spend_by_cat'  => $spendByCat,
                'asset_by_cat'  => $assetByCat,
                'price_changes' => $priceChanges,
                'tco'           => array_slice($tco, 0, 20, true),
                'activity'      => $activity,
                'notifications' => $notifs,
                'unread'        => Reminders::unreadCount($uid),
                'today'         => $today,
            ],
        ]);
    }

    json_fail('unknown action', 422);
} catch (Throwable $ex) {
    if (IS_DEBUG) throw $ex;
    error_log('keepux dashboard: ' . $ex->getMessage());
    json_fail('server error', 500);
}
