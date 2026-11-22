# Keepux — کیپوکس

**Everything you own. Everything you pay for. Nothing you forget.**

Keepux is a personal asset & subscription management platform — a private vault for
your belongings, purchase info, warranties, repairs, documents, subscriptions and
recurring costs. Part of the [Jarvixxx](https://jx3.ir) ecosystem
(alongside [Resux](https://resux.jx3.ir)), sharing **one Jarvix Account** across services.

## Modules

| Module | What it does |
| --- | --- |
| **Overview** | Dashboard: assets, active subs, monthly/yearly recurring, warranty status, upcoming renewals & expirations, activity feed |
| **My Assets** | Register belongings (laptop, phone, vehicle, …) with purchase info, serial, warranty dates, notes |
| **Warranty tracker** | active / expiring (≤30d) / expired / none — per asset, auto-computed |
| **Repairs** | Repair history per asset: date, problem, technician, cost, parts, notes |
| **Subscriptions** | Recurring services with cycle (daily…custom), next billing, statuses, price-change history, payment history, cancellation URL |
| **Smart reminders** | 30/14/7/3/1/0-day schedules for warranty, renewals, repairs, documents + custom; idempotent notification engine |
| **Documents** | Private vault (PDF/JPG/PNG/WEBP ≤ 8MB) linked to assets or subscriptions, streamed only to the owner |
| **Insights** | Asset value, repair spend, spend by category, warranty donut, True Cost of Ownership (purchase + repairs), actual vs estimated costs |

## Stack (cPanel-friendly)

- PHP 8+ (sessions, PDO, prepared statements) — no framework, no composer
- MySQL (production) / SQLite (dev fallback) — schema auto-installed on first run
- Vanilla HTML/CSS/JS SPA (dark/light, fa/en, full RTL)
- Private file storage outside `public_html` when possible
- cPanel Cron: `curl -s "https://keepux.jx3.ir/api/cron.php?k=SECRET" >/dev/null 2>&1` (reminder engine also runs opportunistically on dashboard load, so cron is optional)

## Install on cPanel

1. Upload the `keepux/` contents to `public_html/keepux.jx3.ir/` (the subdomain docroot).
2. Create a MySQL database + user in cPanel, grant all privileges.
3. `cp config.example.php config.php` and fill in DB credentials, `app_url`,
   and a random `cron_secret` (`php -r "echo bin2hex(random_bytes(24));"`).
4. Set `storage_path` to a directory **outside** the web root (e.g. `/home/USER/keepux_data/files`)
   and make sure PHP can write to it (755 + ownership, or 775).
5. Open `https://keepux.jx3.ir/` — tables are created automatically on first request.
   Sign up → you have a Jarvix Account.
6. (Optional) add the cron job above every 15 minutes in cPanel.

Session cookie is scoped to `.jx3.ir` so the same login is shared with
`resux.jx3.ir` and `jx3.ir` where they consume it.

## Security

- `password_hash()` / `password_verify()` with transparent rehashing
- CSRF token on every mutating request (header `X-CSRF-Token`)
- PDO prepared statements everywhere; ownership checked server-side on every row
- Uploads: MIME sniffed via `fileinfo`, extension whitelist, size cap, random stored names,
  streamed through authenticated PHP — never a public URL
- Rate limiting on login/signup/API per IP
- Errors logged server-side, never leaked to the client (unless `debug`)

## Structure

```
keepux/
├── index.php            # SPA shell (pre-renders auth state)
├── config.example.php   # copy to config.php
├── .htaccess
├── manifest.webmanifest
├── api/                 # REST-style JSON endpoints
│   ├── auth.php         # signup/login/logout/session/update/password
│   ├── assets.php       # + repairs
│   ├── subscriptions.php# + payments + price changes
│   ├── reminders.php    # + notifications
│   ├── documents.php    # + private file streaming
│   ├── dashboard.php    # summary + insights
│   └── cron.php         # cron endpoint (secret-protected)
├── account/api.php      # Jarvix Account bridge for resux.jx3.ir (CORS-scoped)
├── lib/                 # bootstrap, Auth, Csrf, RateLimiter, Services, Validate
├── schema/              # keepux.sql (MySQL) + keepux_sqlite.sql (dev)
└── assets/              # css/js/fonts/img — no build step
```

## Roadmap (architecture-ready, not in MVP)

OCR receipt scanning · AI assistant · QR asset tags · family workspaces ·
PDF/CSV exports · PWA push · public API.

---

© 2026 Jarvixxx — keepux.jx3.ir
