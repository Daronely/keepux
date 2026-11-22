<?php
/**
 * Keepux — application shell (single entry, SPA-style vanilla JS app).
 * PHP pre-renders auth state to avoid a flash of the wrong screen.
 */

declare(strict_types=1);
require_once __DIR__ . '/lib/bootstrap.php';
require_once __DIR__ . '/lib/Auth.php';
require_once __DIR__ . '/lib/Csrf.php';

Auth::boot();
$user = Auth::user();
$lang = $user['lang'] ?? ($_COOKIE['jx3_lang'] ?? 'fa');
if (!in_array($lang, ['fa', 'en'], true)) $lang = 'fa';
$theme = $user['theme'] ?? 'dark';
$dir = $lang === 'fa' ? 'rtl' : 'ltr';
$csrf = $user ? Csrf::token() : '';
?>
<!DOCTYPE html>
<html lang="<?= e($lang) ?>" dir="<?= $dir ?>" data-theme="<?= e($theme) ?>" class="no-js">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= $lang === 'fa' ? 'کیپوکس — دارایی‌ها و اشتراک‌هایت را نگه دار' : 'Keepux — Everything you own. Everything you pay for.' ?></title>
<meta name="description" content="<?= $lang === 'fa' ? 'کیپوکس: پلتفرم مدیریت دارایی‌های شخصی، گارانتی‌ها، اشتراک‌ها و هزینه‌های تکرارشونده. همه‌چیز یک‌جا، هیچ‌وقت فراموش نمی‌شود.' : 'Keepux: personal asset management, warranties, subscriptions and recurring costs — all in one place, nothing forgotten.' ?>">
<meta name="robots" content="noindex, follow">
<meta name="theme-color" content="#0d1017">
<link rel="icon" type="image/svg+xml" href="assets/img/favicon.svg">
<link rel="apple-touch-icon" href="assets/img/icon-192.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="preload" href="assets/fonts/Vazirmatn-VF.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/css/app.css?v=1">
<script>document.documentElement.classList.remove('no-js');</script>
</head>
<body>
<div id="root">
  <div class="auth-wrap"><div class="card auth-card"><div class="a-logo"><?= SVG::logo() ?></div><div class="skeleton" style="height:22px;width:60%;margin:10px auto"></div><div class="skeleton" style="height:14px;width:80%;margin:0 auto 18px"></div><div class="skeleton" style="height:44px"></div></div></div>
</div>
<div class="toasts" id="toasts"></div>
<script>
window.KBOOT = {
  user: <?= json_encode($user, JSON_UNESCAPED_UNICODE) ?: 'null' ?>,
  csrf: <?= json_encode($csrf) ?>,
  lang: <?= json_encode($lang) ?>
};
</script>
<script src="assets/js/app.js?v=1"></script>
</body>
</html>
<?php

/** inline SVG icon set (server-side definition reused by JS via template) */
final class SVG {
    public static function logo(): string {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4v5c0 4.6-3.2 7.4-8 9-4.8-1.6-8-4.4-8-9V7l8-4z"/><path d="M9 12l2 2 4-4" stroke="#bfeee6"/></svg>';
    }
}
