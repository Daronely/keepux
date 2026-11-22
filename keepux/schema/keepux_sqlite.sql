-- Keepux — SQLite schema (local dev / minimal hosts). Same shape as MySQL version.

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  timezone      TEXT NOT NULL DEFAULT 'Asia/Tehran',
  lang          TEXT NOT NULL DEFAULT 'fa',
  theme         TEXT NOT NULL DEFAULT 'dark',
  currency      TEXT NOT NULL DEFAULT 'USD',
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS assets (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  category       TEXT NOT NULL DEFAULT 'other',
  brand          TEXT NOT NULL DEFAULT '',
  model          TEXT NOT NULL DEFAULT '',
  serial_number  TEXT NOT NULL DEFAULT '',
  purchase_date  TEXT,
  purchase_price REAL,
  currency       TEXT NOT NULL DEFAULT 'USD',
  seller         TEXT NOT NULL DEFAULT '',
  warranty_start TEXT,
  warranty_end   TEXT,
  photo          TEXT NOT NULL DEFAULT '',
  description    TEXT,
  notes          TEXT,
  status         TEXT NOT NULL DEFAULT 'owned',
  sold_price     REAL,
  sold_date      TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_assets_user ON assets(user_id);
CREATE INDEX IF NOT EXISTS idx_assets_warranty ON assets(user_id, warranty_end);

CREATE TABLE IF NOT EXISTS repairs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id    INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  repair_date TEXT NOT NULL,
  problem     TEXT NOT NULL,
  technician  TEXT NOT NULL DEFAULT '',
  cost        REAL,
  currency    TEXT NOT NULL DEFAULT 'USD',
  parts       TEXT NOT NULL DEFAULT '',
  invoice_doc INTEGER,
  notes       TEXT,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_repairs_asset ON repairs(asset_id);
CREATE INDEX IF NOT EXISTS idx_repairs_user ON repairs(user_id);

CREATE TABLE IF NOT EXISTS subscriptions (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  category         TEXT NOT NULL DEFAULT 'other',
  price            REAL NOT NULL DEFAULT 0,
  currency         TEXT NOT NULL DEFAULT 'USD',
  billing_cycle    TEXT NOT NULL DEFAULT 'monthly',
  custom_days      INTEGER,
  start_date       TEXT NOT NULL,
  next_billing     TEXT,
  payment_method   TEXT NOT NULL DEFAULT '',
  status           TEXT NOT NULL DEFAULT 'active',
  website          TEXT NOT NULL DEFAULT '',
  cancel_url       TEXT NOT NULL DEFAULT '',
  cancel_notes     TEXT NOT NULL DEFAULT '',
  description      TEXT,
  notes            TEXT,
  last_used        TEXT,
  cancelled_at     TEXT,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_subs_user ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subs_next ON subscriptions(user_id, status, next_billing);

CREATE TABLE IF NOT EXISTS payment_history (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  subscription_id INTEGER NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  paid_at         TEXT NOT NULL,
  amount          REAL NOT NULL,
  currency        TEXT NOT NULL DEFAULT 'USD',
  note            TEXT NOT NULL DEFAULT '',
  created_at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_pay_sub ON payment_history(subscription_id);
CREATE INDEX IF NOT EXISTS idx_pay_user ON payment_history(user_id, paid_at);

CREATE TABLE IF NOT EXISTS price_changes (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  subscription_id INTEGER NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  old_price       REAL NOT NULL,
  new_price       REAL NOT NULL,
  currency        TEXT NOT NULL DEFAULT 'USD',
  changed_at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_price_sub ON price_changes(subscription_id);

CREATE TABLE IF NOT EXISTS documents (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  doc_type        TEXT NOT NULL DEFAULT 'other',
  filename        TEXT NOT NULL,
  orig_name       TEXT NOT NULL,
  mime            TEXT NOT NULL,
  size            INTEGER NOT NULL,
  asset_id        INTEGER REFERENCES assets(id) ON DELETE SET NULL,
  subscription_id INTEGER REFERENCES subscriptions(id) ON DELETE SET NULL,
  expires         TEXT,
  notes           TEXT NOT NULL DEFAULT '',
  created_at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_docs_user ON documents(user_id);
CREATE INDEX IF NOT EXISTS idx_docs_asset ON documents(asset_id);
CREATE INDEX IF NOT EXISTS idx_docs_sub ON documents(subscription_id);

CREATE TABLE IF NOT EXISTS reminders (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind            TEXT NOT NULL,
  asset_id        INTEGER REFERENCES assets(id) ON DELETE CASCADE,
  subscription_id INTEGER REFERENCES subscriptions(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  event_date      TEXT NOT NULL,
  offsets_days    TEXT NOT NULL DEFAULT '30,14,7,3,1,0',
  is_done         INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rem_user ON reminders(user_id, is_done, event_date);

CREATE TABLE IF NOT EXISTS notifications (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reminder_id INTEGER REFERENCES reminders(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,
  title       TEXT NOT NULL,
  body        TEXT NOT NULL DEFAULT '',
  dedup_key   TEXT NOT NULL,
  is_read     INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL,
  UNIQUE(user_id, dedup_key)
);
CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, is_read);

CREATE TABLE IF NOT EXISTS activity_logs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL DEFAULT '',
  entity_id  INTEGER,
  detail     TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_act_user ON activity_logs(user_id, created_at);

CREATE TABLE IF NOT EXISTS settings (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  prefs_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL
);
