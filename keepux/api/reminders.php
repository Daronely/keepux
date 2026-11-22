<?php
/**
 * Keepux — reminders + notifications API
 * POST api/reminders.php {action: list|create|update|delete|done|notifs|notif_read|notif_read_all}
 */

declare(strict_types=1);
require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/../lib/Auth.php';
require_once __DIR__ . '/../lib/Csrf.php';
require_once __DIR__ . '/../lib/Validate.php';
require_once __DIR__ . '/../lib/Services.php';

header('Content-Type: application/json; charset=utf-8');

$KINDS = ['warranty','renewal','repair','custom','document'];

$in = V::body();
$action = (string)($in['action'] ?? '');
$me = Auth::checkApi();
$uid = (int)$me['id'];

try {
    switch ($action) {

    case 'list': {
        $rows = q_all('SELECT * FROM reminders WHERE user_id = ? ORDER BY is_done ASC, event_date ASC', [$uid]);
        foreach ($rows as &$r) {
            $r['days_left'] = Calc::daysBetween(today(), (string)$r['event_date']);
        }
        json_out(['ok' => true, 'reminders' => $rows]);
    }

    case 'create': {
        Csrf::verifyRequest();
        RateLimiter::hit('api', ...($CFG['rate_api'] ?? [120, 60]));
        $kind = V::in($in['kind'] ?? 'custom', $KINDS, 'custom');
        $eventDate = V::date($in['event_date'] ?? null, 'event date required');
        if (!$eventDate) json_fail('event date required');
        $offsets = '30,14,7,3,1,0';
        if (is_string($in['offsets_days'] ?? null) && preg_match('/^\d{1,4}(,\d{1,4})*$/', $in['offsets_days'])) {
            $offsets = $in['offsets_days'];
        }
        $title = V::str($in['title'] ?? '', 190, 1, 'title required');
        $assetId = !empty($in['asset_id']) ? V::id($in['asset_id']) : null;
        $subId   = !empty($in['subscription_id']) ? V::id($in['subscription_id']) : null;
        if ($assetId && !q_one('SELECT id FROM assets WHERE id=? AND user_id=?', [$assetId, $uid])) json_fail('asset not found', 404);
        if ($subId && !q_one('SELECT id FROM subscriptions WHERE id=? AND user_id=?', [$subId, $uid])) json_fail('subscription not found', 404);
        q('INSERT INTO reminders (user_id, kind, asset_id, subscription_id, title, event_date, offsets_days, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)',
          [$uid, $kind, $assetId, $subId, $title, $eventDate, $offsets, now(), now()]);
        $id = last_id();
        Activity::log($uid, 'create', 'reminder', $id, $title);
        json_out(['ok' => true, 'reminder' => q_one('SELECT * FROM reminders WHERE id = ?', [$id])]);
    }

    case 'update': {
        Csrf::verifyRequest();
        $id = V::id($in['id'] ?? 0);
        if (!q_one('SELECT id FROM reminders WHERE id = ? AND user_id = ?', [$id, $uid])) json_fail('reminder not found', 404);
        $title = V::str($in['title'] ?? '', 190, 1, 'title required');
        $eventDate = V::date($in['event_date'] ?? null, 'event date required');
        if (!$eventDate) json_fail('event date required');
        $offsets = is_string($in['offsets_days'] ?? null) && preg_match('/^\d{1,4}(,\d{1,4})*$/', $in['offsets_days'])
            ? $in['offsets_days'] : '30,14,7,3,1,0';
        q('UPDATE reminders SET title=?, event_date=?, offsets_days=?, updated_at=? WHERE id=? AND user_id=?',
          [$title, $eventDate, $offsets, now(), $id, $uid]);
        Activity::log($uid, 'update', 'reminder', $id, $title);
        json_out(['ok' => true]);
    }

    case 'done': {
        Csrf::verifyRequest();
        $id = V::id($in['id'] ?? 0);
        if (!q_one('SELECT id FROM reminders WHERE id = ? AND user_id = ?', [$id, $uid])) json_fail('reminder not found', 404);
        $done = !empty($in['done']) ? 1 : 0;
        q('UPDATE reminders SET is_done=?, updated_at=? WHERE id=? AND user_id=?', [$done, now(), $id, $uid]);
        json_out(['ok' => true]);
    }

    case 'delete': {
        Csrf::verifyRequest();
        $id = V::id($in['id'] ?? 0);
        if (!q_one('SELECT id FROM reminders WHERE id = ? AND user_id = ?', [$id, $uid])) json_fail('reminder not found', 404);
        q('DELETE FROM reminders WHERE id = ? AND user_id = ?', [$id, $uid]);
        Activity::log($uid, 'delete', 'reminder', $id, '');
        json_out(['ok' => true]);
    }

    /* ---- notifications ---- */

    case 'notifs': {
        // opportunistic engine run keeps reminders fresh even without cron
        Reminders::runEngine();
        $rows = q_all('SELECT n.*, r.event_date FROM notifications n LEFT JOIN reminders r ON r.id = n.reminder_id WHERE n.user_id = ? ORDER BY n.id DESC LIMIT 50', [$uid]);
        json_out(['ok' => true, 'notifications' => $rows, 'unread' => Reminders::unreadCount($uid)]);
    }

    case 'notif_read': {
        $id = V::id($in['id'] ?? 0);
        q('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [$id, $uid]);
        json_out(['ok' => true]);
    }

    case 'notif_read_all': {
        q('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [$uid]);
        json_out(['ok' => true]);
    }

    default:
        json_fail('unknown action', 422);
    }
} catch (Throwable $ex) {
    if (IS_DEBUG) throw $ex;
    error_log('keepux reminders: ' . $ex->getMessage());
    json_fail('server error', 500);
}
