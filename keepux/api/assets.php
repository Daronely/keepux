<?php
/**
 * Keepux — assets + repairs API
 * POST api/assets.php {action: list|get|create|update|delete|repair_add|repair_delete}
 */

declare(strict_types=1);
require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/../lib/Auth.php';
require_once __DIR__ . '/../lib/Csrf.php';
require_once __DIR__ . '/../lib/Validate.php';
require_once __DIR__ . '/../lib/Services.php';

header('Content-Type: application/json; charset=utf-8');

$CATS = ['laptop','phone','tablet','electronics','appliance','camera','vehicle','furniture','equipment','other'];

$in = V::body();
$action = (string)($in['action'] ?? '');
$me = Auth::checkApi();
$uid = (int)$me['id'];

function asset_row(array $a): array {
    $a['warranty_status'] = Calc::warrantyStatus($a['warranty_start'] ?? null, $a['warranty_end'] ?? null);
    return $a;
}

try {
    switch ($action) {

    case 'list': {
        $rows = q_all('SELECT * FROM assets WHERE user_id = ? ORDER BY updated_at DESC', [$uid]);
        foreach ($rows as &$r) $r = asset_row($r);
        json_out(['ok' => true, 'assets' => $rows]);
    }

    case 'get': {
        $id = V::id($in['id'] ?? 0);
        $a = q_one('SELECT * FROM assets WHERE id = ? AND user_id = ?', [$id, $uid]);
        if (!$a) json_fail('asset not found', 404);
        $a = asset_row($a);
        $a['repairs'] = q_all('SELECT * FROM repairs WHERE asset_id = ? ORDER BY repair_date DESC', [$id]);
        $a['documents'] = q_all('SELECT id, title, doc_type, filename, orig_name, mime, size, created_at FROM documents WHERE asset_id = ? ORDER BY id DESC', [$id]);
        json_out(['ok' => true, 'asset' => $a]);
    }

    case 'create': {
        Csrf::verifyRequest();
        RateLimiter::hit('api', ...($CFG['rate_api'] ?? [120, 60]));
        $a = [
            'name' => V::str($in['name'] ?? '', 190, 1, 'name required'),
            'category' => V::in($in['category'] ?? 'other', $CATS, 'other'),
            'brand' => V::optStr($in['brand'] ?? '', 120),
            'model' => V::optStr($in['model'] ?? '', 190),
            'serial_number' => V::optStr($in['serial_number'] ?? '', 190),
            'purchase_date' => V::date($in['purchase_date'] ?? null),
            'purchase_price' => V::money($in['purchase_price'] ?? null),
            'currency' => V::currency($in['currency'] ?? 'USD'),
            'seller' => V::optStr($in['seller'] ?? '', 190),
            'warranty_start' => V::date($in['warranty_start'] ?? null),
            'warranty_end' => V::date($in['warranty_end'] ?? null),
            'description' => V::optStr($in['description'] ?? '', 5000),
            'notes' => V::optStr($in['notes'] ?? '', 5000),
        ];
        q('INSERT INTO assets (user_id, name, category, brand, model, serial_number, purchase_date, purchase_price, currency, seller, warranty_start, warranty_end, description, notes, created_at, updated_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
          [$uid, $a['name'], $a['category'], $a['brand'], $a['model'], $a['serial_number'],
           $a['purchase_date'], $a['purchase_price'], $a['currency'], $a['seller'],
           $a['warranty_start'], $a['warranty_end'], $a['description'], $a['notes'], now(), now()]);
        $id = last_id();
        $full = q_one('SELECT * FROM assets WHERE id = ?', [$id]);
        Reminders::createForAsset($full);
        Activity::log($uid, 'create', 'asset', $id, $a['name']);
        json_out(['ok' => true, 'asset' => asset_row($full)]);
    }

    case 'update': {
        Csrf::verifyRequest();
        $id = V::id($in['id'] ?? 0);
        if (!q_one('SELECT id FROM assets WHERE id = ? AND user_id = ?', [$id, $uid])) json_fail('asset not found', 404);
        $a = [
            'name' => V::str($in['name'] ?? '', 190, 1, 'name required'),
            'category' => V::in($in['category'] ?? 'other', $CATS, 'other'),
            'brand' => V::optStr($in['brand'] ?? '', 120),
            'model' => V::optStr($in['model'] ?? '', 190),
            'serial_number' => V::optStr($in['serial_number'] ?? '', 190),
            'purchase_date' => V::date($in['purchase_date'] ?? null),
            'purchase_price' => V::money($in['purchase_price'] ?? null),
            'currency' => V::currency($in['currency'] ?? 'USD'),
            'seller' => V::optStr($in['seller'] ?? '', 190),
            'warranty_start' => V::date($in['warranty_start'] ?? null),
            'warranty_end' => V::date($in['warranty_end'] ?? null),
            'status' => V::in($in['status'] ?? 'owned', ['owned','sold','lost','scrapped'], 'owned'),
            'sold_price' => V::money($in['sold_price'] ?? null),
            'sold_date' => V::date($in['sold_date'] ?? null),
            'description' => V::optStr($in['description'] ?? '', 5000),
            'notes' => V::optStr($in['notes'] ?? '', 5000),
        ];
        q('UPDATE assets SET name=?, category=?, brand=?, model=?, serial_number=?, purchase_date=?, purchase_price=?, currency=?, seller=?, warranty_start=?, warranty_end=?, status=?, sold_price=?, sold_date=?, description=?, notes=?, updated_at=? WHERE id=? AND user_id=?',
          [$a['name'], $a['category'], $a['brand'], $a['model'], $a['serial_number'],
           $a['purchase_date'], $a['purchase_price'], $a['currency'], $a['seller'],
           $a['warranty_start'], $a['warranty_end'], $a['status'], $a['sold_price'], $a['sold_date'],
           $a['description'], $a['notes'], now(), $id, $uid]);
        $full = q_one('SELECT * FROM assets WHERE id = ?', [$id]);
        Reminders::createForAsset($full);
        Activity::log($uid, 'update', 'asset', $id, $a['name']);
        json_out(['ok' => true, 'asset' => asset_row($full)]);
    }

    case 'delete': {
        Csrf::verifyRequest();
        $id = V::id($in['id'] ?? 0);
        $a = q_one('SELECT name, photo FROM assets WHERE id = ? AND user_id = ?', [$id, $uid]);
        if (!$a) json_fail('asset not found', 404);
        q('DELETE FROM assets WHERE id = ? AND user_id = ?', [$id, $uid]);
        if ($a['photo']) Vault::delete($uid, $a['photo']);
        Activity::log($uid, 'delete', 'asset', $id, $a['name']);
        json_out(['ok' => true]);
    }

    /* ---- repairs ---- */

    case 'repair_add': {
        Csrf::verifyRequest();
        $assetId = V::id($in['asset_id'] ?? 0);
        if (!q_one('SELECT id FROM assets WHERE id = ? AND user_id = ?', [$assetId, $uid])) json_fail('asset not found', 404);
        $r = [
            'repair_date' => V::date($in['repair_date'] ?? null, 'repair date required') ?? today(),
            'problem' => V::str($in['problem'] ?? '', 500, 1, 'problem description required'),
            'technician' => V::optStr($in['technician'] ?? '', 190),
            'cost' => V::money($in['cost'] ?? null),
            'currency' => V::currency($in['currency'] ?? 'USD'),
            'parts' => V::optStr($in['parts'] ?? '', 500),
            'notes' => V::optStr($in['notes'] ?? '', 2000),
            'invoice_doc' => isset($in['invoice_doc']) && $in['invoice_doc'] ? V::id($in['invoice_doc']) : null,
        ];
        q('INSERT INTO repairs (asset_id, user_id, repair_date, problem, technician, cost, currency, parts, notes, invoice_doc, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
          [$assetId, $uid, $r['repair_date'], $r['problem'], $r['technician'], $r['cost'], $r['currency'], $r['parts'], $r['notes'], $r['invoice_doc'], now()]);
        $rid = last_id();
        // repair reminder (re-check date)
        if (!empty($in['remind_check']) && $r['repair_date']) {
            q('INSERT INTO reminders (user_id, asset_id, kind, title, event_date, offsets_days, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)',
              [$uid, $assetId, 'repair', 'repair_check: ' . $r['problem'], $r['repair_date'], '7,3,1,0', now(), now()]);
        }
        Activity::log($uid, 'repair_add', 'asset', $assetId, $r['problem']);
        json_out(['ok' => true, 'repair' => q_one('SELECT * FROM repairs WHERE id = ?', [$rid])]);
    }

    case 'repair_delete': {
        Csrf::verifyRequest();
        $id = V::id($in['id'] ?? 0);
        if (!q_one('SELECT id FROM repairs WHERE id = ? AND user_id = ?', [$id, $uid])) json_fail('repair not found', 404);
        q('DELETE FROM repairs WHERE id = ? AND user_id = ?', [$id, $uid]);
        Activity::log($uid, 'repair_delete', 'repair', $id, '');
        json_out(['ok' => true]);
    }

    default:
        json_fail('unknown action', 422);
    }
} catch (Throwable $ex) {
    if (IS_DEBUG) throw $ex;
    error_log('keepux assets: ' . $ex->getMessage());
    json_fail('server error', 500);
}
