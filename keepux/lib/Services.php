<?php
/**
 * Keepux — domain services: activity log, calculations (warranty / costs / cycles),
 * reminder scheduling, notification generation, file vault.
 */

declare(strict_types=1);

final class Activity {
    public static function log(int $uid, string $action, string $entity = '', ?int $entityId = null, string $detail = ''): void {
        q('INSERT INTO activity_logs (user_id, action, entity, entity_id, detail, created_at) VALUES (?,?,?,?,?,?)',
          [$uid, $action, $entity, $entityId, mb_substr($detail, 0, 255), now()]);
    }
    public static function recent(int $uid, int $limit = 12): array {
        return q_all('SELECT action, entity, entity_id, detail, created_at FROM activity_logs WHERE user_id = ? ORDER BY id DESC LIMIT ' . (int)$limit, [$uid]);
    }
}

/** Warranty + calendar + currency + billing-cycle math. Pure functions, testable. */
final class Calc {

    public const CYCLE_DAYS = ['daily' => 1, 'weekly' => 7, 'monthly' => 30.4375, 'quarterly' => 91.3125, 'yearly' => 365.25];

    /** warranty status: active|expiring(<=30d)|expired|none */
    public static function warrantyStatus(?string $start, ?string $end, ?string $today = null): string {
        if (!$end) return 'none';
        $today = $today ?? today();
        if ($today > $end) return 'expired';
        $days = self::daysBetween($today, $end);
        return $days <= 30 ? 'expiring' : 'active';
    }

    public static function daysBetween(string $from, string $to): int {
        $a = new DateTimeImmutable($from);
        $b = new DateTimeImmutable($to);
        return (int)$b->diff($a)->format('%r%a');
    }

    /** normalized monthly cost of a subscription */
    public static function monthlyCost(float $price, string $cycle, ?int $customDays = null): float {
        if ($cycle === 'custom' && $customDays && $customDays > 0) return $price * (30.4375 / $customDays);
        $d = self::CYCLE_DAYS[$cycle] ?? 30.4375;
        return $price * (30.4375 / $d);
    }

    public static function yearlyCost(float $price, string $cycle, ?int $customDays = null): float {
        return self::monthlyCost($price, $cycle, $customDays) * 12;
    }

    /** next billing date from a reference date, cycle-aware */
    public static function nextBilling(string $fromDate, string $cycle, ?int $customDays = null, ?string $today = null): ?string {
        $today = $today ?? today();
        $step = match ($cycle) {
            'daily' => 'P1D',
            'weekly' => 'P7D',
            'monthly' => 'P1M',
            'quarterly' => 'P3M',
            'yearly' => 'P1Y',
            default => null,
        };
        $d = new DateTimeImmutable($fromDate);
        if ($step === null) {
            if (!$customDays || $customDays < 1) return null;
            $end = $d->modify('+' . $customDays . ' days');
            while ($end->format('Y-m-d') < $today) $end = $d = $end->modify('+' . $customDays . ' days');
            return $end->format('Y-m-d');
        }
        $end = $d->add(new DateInterval($step));
        while ($end->format('Y-m-d') < $today) { $d = $end; $end = $d->add(new DateInterval($step)); }
        return $end->format('Y-m-d');
    }

    /** sum amounts per currency — never mixes currencies. returns [CUR => sum] */
    public static function sumByCurrency(array $rows, string $field, string $curField = 'currency'): array {
        $out = [];
        foreach ($rows as $r) {
            if ($r[$field] === null || (float)$r[$field] === 0.0) continue;
            $c = strtoupper((string)($r[$curField] ?? 'USD'));
            $out[$c] = ($out[$c] ?? 0) + (float)$r[$field];
        }
        return $out;
    }

    /** format money with currency — never sums mixed */
    public static function money(array $sums, string $primary): string {
        $primary = strtoupper($primary);
        if (count($sums) === 1) {
            $c = array_key_first($sums);
            return number_format($sums[$c], ($sums[$c] == (int)$sums[$c]) ? 0 : 2) . ' ' . $c;
        }
        $parts = [];
        arsort($sums);
        foreach ($sums as $c => $v) $parts[] = number_format($v, ($v == (int)$v) ? 0 : 2) . ' ' . $c;
        return implode(' + ', $parts);
    }
}

/** Reminder scheduling + notification generation (DB-driven, cron-compatible, idempotent). */
final class Reminders {

    public const OFFSETS = [30, 14, 7, 3, 1, 0];

    public static function createForAsset(array $asset): void {
        if (empty($asset['warranty_end'])) return;
        q('DELETE FROM reminders WHERE asset_id = ? AND kind = \'warranty\' AND is_done = 0', [$asset['id']]);
        q('INSERT INTO reminders (user_id, asset_id, kind, title, event_date, offsets_days, created_at, updated_at)
           VALUES (?,?,?,?,?,?,?,?)',
          [$asset['user_id'], $asset['id'], 'warranty',
           'warranty_expires: ' . $asset['name'], $asset['warranty_end'], '30,14,7,3,1,0', now(), now()]);
    }

    public static function createForSubscription(array $sub): void {
        if (empty($sub['next_billing']) || ($sub['status'] ?? 'active') !== 'active') return;
        q('DELETE FROM reminders WHERE subscription_id = ? AND kind = \'renewal\' AND is_done = 0', [$sub['id']]);
        q('INSERT INTO reminders (user_id, subscription_id, kind, title, event_date, offsets_days, created_at, updated_at)
           VALUES (?,?,?,?,?,?,?,?)',
          [$sub['user_id'], $sub['id'], 'renewal',
           'renews: ' . $sub['name'], $sub['next_billing'], '30,14,7,3,1,0', now(), now()]);
    }

    /**
     * run the reminder engine: generate due notifications (dedup via unique key).
     * called by api/cron.php AND opportunistically on dashboard load.
     */
    public static function runEngine(): int {
        $today = today();
        $rows = q_all("SELECT r.*, u.name AS uname FROM reminders r JOIN users u ON u.id = r.user_id WHERE r.is_done = 0");
        $made = 0;
        foreach ($rows as $r) {
            $offsets = array_filter(array_map('intval', explode(',', (string)$r['offsets_days'])), fn($x) => $x >= 0);
            $daysLeft = Calc::daysBetween($today, (string)$r['event_date']);
            // event passed -> done
            if ($daysLeft < 0) {
                q('UPDATE reminders SET is_done = 1, updated_at = ? WHERE id = ?', [now(), $r['id']]);
                continue;
            }
            foreach ($offsets as $off) {
                if ($daysLeft === $off) {
                    self::notify((int)$r['user_id'], $r['kind'], (string)$r['title'],
                        $off === 0 ? 'today' : sprintf('in %d days', $off),
                        $r['id'] . ':off' . $off, (int)$r['id']);
                    $made++;
                }
            }
        }
        return $made;
    }

    public static function notify(int $uid, string $kind, string $title, string $body, string $dedupKey, ?int $reminderId = null): void {
        try {
            q('INSERT INTO notifications (user_id, reminder_id, kind, title, body, dedup_key, created_at) VALUES (?,?,?,?,?,?,?)',
              [$uid, $reminderId, $kind, $title, $body, $kind . ':' . $dedupKey, now()]);
        } catch (Throwable $ex) {
            /* duplicate — already delivered, fine */
        }
    }

    public static function unreadCount(int $uid): int {
        return (int)(q_one('SELECT COUNT(*) c FROM notifications WHERE user_id = ? AND is_read = 0', [$uid])['c'] ?? 0);
    }
}

/** Private file vault — storage outside public html, streamed via api/file.php with auth. */
final class Vault {
    private static function dir(): string {
        $d = STORAGE_PATH . '/u';
        if (!is_dir($d)) @mkdir($d, 0750, true);
        return $d;
    }

    public static function save(int $uid, array $file): array {
        global $CFG;
        if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) json_fail('upload failed');
        if (($file['size'] ?? 0) > ($CFG['upload_max_bytes'] ?? 8388608)) json_fail('file too large');
        $mime = mime_content_type($file['tmp_name']) ?: '';
        $allowed = $CFG['allowed_mimes'] ?? [];
        if (!isset($allowed[$mime])) json_fail('unsupported file type (allowed: PDF, JPG, PNG, WEBP)');

        $ext = $allowed[$mime];
        $stored = bin2hex(random_bytes(16)) . '.' . $ext;
        $sub = self::dir() . '/' . ($uid % 100);
        if (!is_dir($sub)) @mkdir($sub, 0750, true);
        if (!move_uploaded_file($file['tmp_name'], $sub . '/' . $stored) && !rename($file['tmp_name'], $sub . '/' . $stored)) {
            json_fail('could not store file', 500);
        }
        return ['stored' => ($uid % 100) . '/' . $stored, 'mime' => $mime, 'size' => (int)$file['size']];
    }

    public static function storeLocal(int $uid, string $binary, string $mime): array {
        global $CFG;
        if (strlen($binary) > ($CFG['upload_max_bytes'] ?? 8388608)) json_fail('file too large');
        $allowed = $CFG['allowed_mimes'] ?? [];
        if (!isset($allowed[$mime])) json_fail('unsupported mime: ' . $mime);
        $ext = $allowed[$mime];
        $stored = bin2hex(random_bytes(16)) . '.' . $ext;
        $sub = self::dir() . '/' . ($uid % 100);
        if (!is_dir($sub)) @mkdir($sub, 0750, true);
        file_put_contents($sub . '/' . $stored, $binary);
        return ['stored' => ($uid % 100) . '/' . $stored, 'mime' => $mime, 'size' => strlen($binary)];
    }

    public static function delete(int $uid, string $storedPath): void {
        $real = realpath(self::dir() . '/' . ltrim($storedPath, '/'));
        $base = realpath(self::dir());
        if ($real && $base && str_starts_with($real, $base) && is_file($real)) @unlink($real);
    }

    /** stream a stored file with auth already verified by caller */
    public static function stream(string $storedPath): never {
        $real = realpath(self::dir() . '/' . ltrim($storedPath, '/'));
        $base = realpath(self::dir());
        if (!$real || !$base || !str_starts_with($real, $base) || !is_file($real)) json_fail('file not found', 404);
        $mime = mime_content_type($real) ?: 'application/octet-stream';
        header('Content-Type: ' . $mime);
        header('Content-Length: ' . (string)filesize($real));
        header('Cache-Control: private, max-age=3600');
        header('X-Content-Type-Options: nosniff');
        readfile($real);
        exit;
    }
}
