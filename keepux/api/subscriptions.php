<?php
/**
 * Keepux — subscriptions + payment history + price changes API
 * POST api/subscriptions.php {action: list|get|create|update|delete|pay|unpay}
 */

declare(strict_types=1);
require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/../lib/Auth.php';
require_once __DIR__ . '/../lib/Csrf.php';
require_once __DIR__ . '/../lib/Validate.php';
require_once __DIR__ . '/../lib/Services.php';

header('Content-Type: application/json; charset=utf-8');

$CYCLES = ['daily','weekly','monthly','quarterly','yearly','custom'];

$in = V::body();
$action = (string)($in['action'] ?? '');
$me = Auth::checkApi();
$uid = (int)$me['id'];

function sub_row(array $s): array {
    $s['monthly_cost'] = Calc::monthlyCost((float)$s['price'], $s['billing_cycle'], $s['custom_days'] !== null ? (int)$s['custom_days'] : null);
    $s['yearly_cost']  = $s['monthly_cost'] * 12;
    return $s;
}

function sub_input(array $in, array $CYCLES): array {
    $cycle = V::in($in['billing_cycle'] ?? 'monthly', $CYCLES, 'monthly');
    $custom = $cycle === 'custom' ? max(1, min(3650, (int)($in['custom_days'] ?? 30))) : null;
    return [
        'name' => V::str($in['name'] ?? '', 190, 1, 'name required'),
        'category' => V::optStr($in['category'] ?? 'other', 60) ?: 'other',
        'price' => V::money($in['price'] ?? null) ?? 0.0,
        'currency' => V::currency($in['currency'] ?? 'USD'),
        'billing_cycle' => $cycle,
        'custom_days' => $custom,
        'start_date' => V::date($in['start_date'] ?? null, 'start date required'),
        'next_billing' => V::date($in['next_billing'] ?? null),
        'payment_method' => V::optStr($in['payment_method'] ?? '', 60),
        'status' => V::in($in['status'] ?? 'active', ['active','paused','cancelled','expired'], 'active'),
        'website' => V::url($in['website'] ?? ''),
        'cancel_url' => V::url($in['cancel_url'] ?? ''),
        'cancel_notes' => V::optStr($in['cancel_notes'] ?? '', 500),
        'description' => V::optStr($in['description'] ?? '', 5000),
        'notes' => V::optStr($in['notes'] ?? '', 5000),
        'last_used' => V::date($in['last_used'] ?? null),
    ];
}

try {
    switch ($action) {

    case 'list': {
        $rows = q_all('SELECT * FROM subscriptions WHERE user_id = ? ORDER BY updated_at DESC', [$uid]);
        foreach ($rows as &$r) $r = sub_row($r);
        json_out(['ok' => true, 'subscriptions' => $rows]);
    }

    case 'get': {
        $id = V::id($in['id'] ?? 0);
        $s = q_one('SELECT * FROM subscriptions WHERE id = ? AND user_id = ?', [$id, $uid]);
        if (!$s) json_fail('subscription not found', 404);
        $s = sub_row($s);
        $s['payments'] = q_all('SELECT * FROM payment_history WHERE subscription_id = ? ORDER BY paid_at DESC LIMIT 60', [$id]);
        $s['price_changes'] = q_all('SELECT * FROM price_changes WHERE subscription_id = ? ORDER BY changed_at DESC', [$id]);
        $s['documents'] = q_all('SELECT id, title, doc_type, filename, orig_name, mime, size, created_at FROM documents WHERE subscription_id = ? ORDER BY id DESC', [$id]);
        json_out(['ok' => true, 'subscription' => $s]);
    }

    case 'create': {
        Csrf::verifyRequest();
        RateLimiter::hit('api', ...($CFG['rate_api'] ?? [120, 60]));
        $s = sub_input($in, $CYCLES);
        if (!$s['start_date']) json_fail('start date required');
        if (!$s['next_billing'] && $s['status'] === 'active') {
            $s['next_billing'] = Calc::nextBilling($s['start_date'], $s['billing_cycle'], $s['custom_days']);
        }
        q('INSERT INTO subscriptions (user_id, name, category, price, currency, billing_cycle, custom_days, start_date, next_billing, payment_method, status, website, cancel_url, cancel_notes, description, notes, last_used, created_at, updated_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
          [$uid, $s['name'], $s['category'], $s['price'], $s['currency'], $s['billing_cycle'], $s['custom_days'],
           $s['start_date'], $s['next_billing'], $s['payment_method'], $s['status'], $s['website'],
           $s['cancel_url'], $s['cancel_notes'], $s['description'], $s['notes'], $s['last_used'], now(), now()]);
        $id = last_id();
        $full = q_one('SELECT * FROM subscriptions WHERE id = ?', [$id]);
        Reminders::createForSubscription($full);
        Activity::log($uid, 'create', 'subscription', $id, $s['name']);
        json_out(['ok' => true, 'subscription' => sub_row($full)]);
    }

    case 'update': {
        Csrf::verifyRequest();
        $id = V::id($in['id'] ?? 0);
        $old = q_one('SELECT * FROM subscriptions WHERE id = ? AND user_id = ?', [$id, $uid]);
        if (!$old) json_fail('subscription not found', 404);
        $s = sub_input($in, $CYCLES);
        if (!$s['start_date']) json_fail('start date required');
        if (!$s['next_billing'] && $s['status'] === 'active') {
            $s['next_billing'] = Calc::nextBilling($s['start_date'], $s['billing_cycle'], $s['custom_days']);
        }
        q('UPDATE subscriptions SET name=?, category=?, price=?, currency=?, billing_cycle=?, custom_days=?, start_date=?, next_billing=?, payment_method=?, status=?, website=?, cancel_url=?, cancel_notes=?, description=?, notes=?, last_used=?, cancelled_at=?, updated_at=? WHERE id=? AND user_id=?',
          [$s['name'], $s['category'], $s['price'], $s['currency'], $s['billing_cycle'], $s['custom_days'],
           $s['start_date'], $s['next_billing'], $s['payment_method'], $s['status'], $s['website'],
           $s['cancel_url'], $s['cancel_notes'], $s['description'], $s['notes'], $s['last_used'],
           $s['status'] === 'cancelled' ? now() : null, now(), $id, $uid]);
        // price change history
        if ((float)$old['price'] !== (float)$s['price']) {
            q('INSERT INTO price_changes (subscription_id, user_id, old_price, new_price, currency, changed_at) VALUES (?,?,?,?,?,?)',
              [$id, $uid, $old['price'], $s['price'], $s['currency'], now()]);
        }
        $full = q_one('SELECT * FROM subscriptions WHERE id = ?', [$id]);
        Reminders::createForSubscription($full);
        Activity::log($uid, 'update', 'subscription', $id, $s['name']);
        json_out(['ok' => true, 'subscription' => sub_row($full)]);
    }

    case 'delete': {
        Csrf::verifyRequest();
        $id = V::id($in['id'] ?? 0);
        $s = q_one('SELECT name FROM subscriptions WHERE id = ? AND user_id = ?', [$id, $uid]);
        if (!$s) json_fail('subscription not found', 404);
        q('DELETE FROM subscriptions WHERE id = ? AND user_id = ?', [$id, $uid]);
        Activity::log($uid, 'delete', 'subscription', $id, $s['name']);
        json_out(['ok' => true]);
    }

    /* mark a payment done -> record in payment_history + push next_billing forward */
    case 'pay': {
        Csrf::verifyRequest();
        $id = V::id($in['id'] ?? 0);
        $s = q_one('SELECT * FROM subscriptions WHERE id = ? AND user_id = ?', [$id, $uid]);
        if (!$s) json_fail('subscription not found', 404);
        $paidAt = V::date($in['paid_at'] ?? null) ?? today();
        q('INSERT INTO payment_history (subscription_id, user_id, paid_at, amount, currency, note, created_at) VALUES (?,?,?,?,?,?,?)',
          [$id, $uid, $paidAt, $s['price'], $s['currency'], V::optStr($in['note'] ?? '', 255), now()]);
        $next = Calc::nextBilling($paidAt, $s['billing_cycle'], $s['custom_days'] !== null ? (int)$s['custom_days'] : null);
        q('UPDATE subscriptions SET next_billing = ?, updated_at = ? WHERE id = ?', [$next, now(), $id]);
        $full = q_one('SELECT * FROM subscriptions WHERE id = ?', [$id]);
        Reminders::createForSubscription($full);
        Activity::log($uid, 'pay', 'subscription', $id, $s['name']);
        json_out(['ok' => true, 'subscription' => sub_row($full)]);
    }

    case 'unpay': {
        Csrf::verifyRequest();
        $pid = V::id($in['payment_id'] ?? 0);
        if (!q_one('SELECT id FROM payment_history WHERE id = ? AND user_id = ?', [$pid, $uid])) json_fail('payment not found', 404);
        q('DELETE FROM payment_history WHERE id = ? AND user_id = ?', [$pid, $uid]);
        json_out(['ok' => true]);
    }

    default:
        json_fail('unknown action', 422);
    }
} catch (Throwable $ex) {
    if (IS_DEBUG) throw $ex;
    error_log('keepux subs: ' . $ex->getMessage());
    json_fail('server error', 500);
}
