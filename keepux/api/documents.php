<?php
/**
 * Keepux — documents (private vault) API
 * POST api/documents.php  multipart or JSON {action: upload|list|update|delete}
 * GET  api/documents.php?id=xx&download=1  -> stream file (auth via session)
 */

declare(strict_types=1);
require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/../lib/Auth.php';
require_once __DIR__ . '/../lib/Csrf.php';
require_once __DIR__ . '/../lib/Validate.php';
require_once __DIR__ . '/../lib/Services.php';

header('X-Content-Type-Options: nosniff');

$me = Auth::checkApi();
$uid = (int)$me['id'];

/* ---------- GET: stream a document (private, ownership enforced) ---------- */
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    $id = (int)($_GET['id'] ?? 0);
    if ($id <= 0) json_fail('invalid id');
    $d = q_one('SELECT * FROM documents WHERE id = ? AND user_id = ?', [$id, $uid]);
    if (!$d) json_fail('document not found', 404);
    if (!empty($_GET['download'])) {
        header('Content-Disposition: attachment; filename="' . rawurlencode($d['orig_name']) . '"');
    } else {
        header('Content-Disposition: inline; filename="' . rawurlencode($d['orig_name']) . '"');
    }
    Vault::stream((string)$d['filename']);
}

header('Content-Type: application/json; charset=utf-8');

$in = V::body();
$action = (string)($in['action'] ?? 'upload');

try {
    switch ($action) {

    case 'upload': {
        Csrf::verifyRequest();
        RateLimiter::hit('api', ...($CFG['rate_api'] ?? [120, 60]));
        if (empty($_FILES['file'])) json_fail('no file uploaded');
        $meta = Vault::save($uid, $_FILES['file']);
        $title = V::optStr($in['title'] ?? '', 190);
        if ($title === '' && !empty($_FILES['file']['name'])) $title = mb_substr((string)$_FILES['file']['name'], 0, 190);
        $assetId = !empty($in['asset_id']) ? V::id($in['asset_id']) : null;
        $subId   = !empty($in['subscription_id']) ? V::id($in['subscription_id']) : null;
        if ($assetId && !q_one('SELECT id FROM assets WHERE id=? AND user_id=?', [$assetId, $uid])) json_fail('asset not found', 404);
        if ($subId && !q_one('SELECT id FROM subscriptions WHERE id=? AND user_id=?', [$subId, $uid])) json_fail('subscription not found', 404);
        $docType = V::in($in['doc_type'] ?? 'other', ['receipt','warranty','manual','serial_photo','invoice','other'], 'other');
        $expires = V::date($in['expires'] ?? null);
        q('INSERT INTO documents (user_id, title, doc_type, filename, orig_name, mime, size, asset_id, subscription_id, expires, notes, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
          [$uid, $title, $docType, $meta['stored'], (string)($_FILES['file']['name'] ?? $title),
           $meta['mime'], $meta['size'], $assetId, $subId, $expires, V::optStr($in['notes'] ?? '', 500), now()]);
        $id = last_id();
        // document-expiry reminder
        if ($expires) {
            q('INSERT INTO reminders (user_id, kind, title, event_date, offsets_days, created_at, updated_at) VALUES (?,?,?,?,?,?,?)',
              [$uid, 'document', 'doc_expires: ' . ($title ?: 'document'), $expires, '30,14,7,3,1,0', now(), now()]);
        }
        Activity::log($uid, 'upload', 'document', $id, $title);
        json_out(['ok' => true, 'document' => q_one('SELECT * FROM documents WHERE id = ?', [$id])]);
    }

    case 'list': {
        $rows = q_all(
            'SELECT d.*, a.name AS asset_name, s.name AS sub_name
             FROM documents d
             LEFT JOIN assets a ON a.id = d.asset_id
             LEFT JOIN subscriptions s ON s.id = d.subscription_id
             WHERE d.user_id = ? ORDER BY d.id DESC', [$uid]);
        json_out(['ok' => true, 'documents' => $rows]);
    }

    case 'update': {
        Csrf::verifyRequest();
        $id = V::id($in['id'] ?? 0);
        if (!q_one('SELECT id FROM documents WHERE id = ? AND user_id = ?', [$id, $uid])) json_fail('document not found', 404);
        $title = V::str($in['title'] ?? '', 190, 1, 'title required');
        $docType = V::in($in['doc_type'] ?? 'other', ['receipt','warranty','manual','serial_photo','invoice','other'], 'other');
        $assetId = !empty($in['asset_id']) ? V::id($in['asset_id']) : null;
        $subId   = !empty($in['subscription_id']) ? V::id($in['subscription_id']) : null;
        $expires = V::date($in['expires'] ?? null);
        q('UPDATE documents SET title=?, doc_type=?, asset_id=?, subscription_id=?, expires=?, notes=? WHERE id=? AND user_id=?',
          [$title, $docType, $assetId, $subId, $expires, V::optStr($in['notes'] ?? '', 500), $id, $uid]);
        Activity::log($uid, 'update', 'document', $id, $title);
        json_out(['ok' => true]);
    }

    case 'delete': {
        Csrf::verifyRequest();
        $id = V::id($in['id'] ?? 0);
        $d = q_one('SELECT * FROM documents WHERE id = ? AND user_id = ?', [$id, $uid]);
        if (!$d) json_fail('document not found', 404);
        q('DELETE FROM documents WHERE id = ? AND user_id = ?', [$id, $uid]);
        Vault::delete($uid, (string)$d['filename']);
        Activity::log($uid, 'delete', 'document', $id, $d['title']);
        json_out(['ok' => true]);
    }

    default:
        json_fail('unknown action', 422);
    }
} catch (Throwable $ex) {
    if (IS_DEBUG) throw $ex;
    error_log('keepux docs: ' . $ex->getMessage());
    json_fail('server error', 500);
}
