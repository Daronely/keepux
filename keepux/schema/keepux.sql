-- Keepux — MySQL schema (cPanel production)
-- Engine InnoDB, utf8mb4. All timestamps UTC (DATETIME).

CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(190) NOT NULL UNIQUE,
  name          VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  timezone      VARCHAR(64)  NOT NULL DEFAULT 'Asia/Tehran',
  lang          VARCHAR(5)   NOT NULL DEFAULT 'fa',
  theme         VARCHAR(10)  NOT NULL DEFAULT 'dark',
  currency      VARCHAR(5)   NOT NULL DEFAULT 'USD',
  created_at    DATETIME NOT NULL,
  updated_at    DATETIME NOT NULL,
  last_login_at DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS assets (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id        INT UNSIGNED NOT NULL,
  name           VARCHAR(190) NOT NULL,
  category       VARCHAR(60)  NOT NULL DEFAULT 'other',
  brand          VARCHAR(120) NOT NULL DEFAULT '',
  model          VARCHAR(190) NOT NULL DEFAULT '',
  serial_number  VARCHAR(190) NOT NULL DEFAULT '',
  purchase_date  DATE NULL,
  purchase_price DECIMAL(14,2) NULL,
  currency       VARCHAR(5)   NOT NULL DEFAULT 'USD',
  seller         VARCHAR(190) NOT NULL DEFAULT '',
  warranty_start DATE NULL,
  warranty_end   DATE NULL,
  photo          VARCHAR(255) NOT NULL DEFAULT '',   -- stored filename of main photo
  description    TEXT NULL,
  notes          TEXT NULL,
  status         VARCHAR(12)  NOT NULL DEFAULT 'owned',   -- owned|sold|lost|scrapped
  sold_price     DECIMAL(14,2) NULL,
  sold_date      DATE NULL,
  created_at     DATETIME NOT NULL,
  updated_at     DATETIME NOT NULL,
  INDEX idx_assets_user (user_id),
  INDEX idx_assets_warranty (user_id, warranty_end),
  CONSTRAINT fk_assets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS repairs (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  asset_id    INT UNSIGNED NOT NULL,
  user_id     INT UNSIGNED NOT NULL,
  repair_date DATE NOT NULL,
  problem     VARCHAR(500) NOT NULL,
  technician  VARCHAR(190) NOT NULL DEFAULT '',
  cost        DECIMAL(14,2) NULL,
  currency    VARCHAR(5)  NOT NULL DEFAULT 'USD',
  parts       VARCHAR(500) NOT NULL DEFAULT '',
  invoice_doc INT UNSIGNED NULL,               -- documents.id
  notes       TEXT NULL,
  created_at  DATETIME NOT NULL,
  INDEX idx_repairs_asset (asset_id),
  INDEX idx_repairs_user (user_id),
  CONSTRAINT fk_repairs_asset FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
  CONSTRAINT fk_repairs_user  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscriptions (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id          INT UNSIGNED NOT NULL,
  name             VARCHAR(190) NOT NULL,
  category         VARCHAR(60)  NOT NULL DEFAULT 'other',
  price            DECIMAL(14,2) NOT NULL DEFAULT 0,
  currency         VARCHAR(5)   NOT NULL DEFAULT 'USD',
  billing_cycle    VARCHAR(12)  NOT NULL DEFAULT 'monthly',  -- daily|weekly|monthly|quarterly|yearly|custom
  custom_days      SMALLINT UNSIGNED NULL,                    -- for custom cycle
  start_date       DATE NOT NULL,
  next_billing     DATE NULL,
  payment_method   VARCHAR(60)  NOT NULL DEFAULT '',
  status           VARCHAR(12)  NOT NULL DEFAULT 'active',    -- active|paused|cancelled|expired
  website          VARCHAR(255) NOT NULL DEFAULT '',
  cancel_url       VARCHAR(255) NOT NULL DEFAULT '',
  cancel_notes     VARCHAR(500) NOT NULL DEFAULT '',
  description      TEXT NULL,
  notes            TEXT NULL,
  last_used        DATE NULL,                 -- manual usage tracking
  cancelled_at     DATETIME NULL,
  created_at       DATETIME NOT NULL,
  updated_at       DATETIME NOT NULL,
  INDEX idx_subs_user (user_id),
  INDEX idx_subs_next (user_id, status, next_billing),
  CONSTRAINT fk_subs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payment_history (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subscription_id INT UNSIGNED NOT NULL,
  user_id        INT UNSIGNED NOT NULL,
  paid_at        DATE NOT NULL,
  amount         DECIMAL(14,2) NOT NULL,
  currency       VARCHAR(5)   NOT NULL DEFAULT 'USD',
  note           VARCHAR(255) NOT NULL DEFAULT '',
  created_at     DATETIME NOT NULL,
  INDEX idx_pay_sub (subscription_id),
  INDEX idx_pay_user (user_id, paid_at),
  CONSTRAINT fk_pay_sub  FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE,
  CONSTRAINT fk_pay_user FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS price_changes (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subscription_id INT UNSIGNED NOT NULL,
  user_id         INT UNSIGNED NOT NULL,
  old_price       DECIMAL(14,2) NOT NULL,
  new_price       DECIMAL(14,2) NOT NULL,
  currency        VARCHAR(5)   NOT NULL DEFAULT 'USD',
  changed_at      DATETIME NOT NULL,
  INDEX idx_price_sub (subscription_id),
  CONSTRAINT fk_price_sub FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS documents (
  id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id   INT UNSIGNED NOT NULL,
  title     VARCHAR(190) NOT NULL,
  doc_type  VARCHAR(30)  NOT NULL DEFAULT 'other', -- receipt|warranty|manual|serial_photo|invoice|other
  filename  VARCHAR(255) NOT NULL,                 -- stored random name
  orig_name VARCHAR(255) NOT NULL,
  mime      VARCHAR(100) NOT NULL,
  size      INT UNSIGNED NOT NULL,
  asset_id  INT UNSIGNED NULL,
  subscription_id INT UNSIGNED NULL,
  expires   DATE NULL,                             -- e.g. document expiry
  notes     VARCHAR(500) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL,
  INDEX idx_docs_user (user_id),
  INDEX idx_docs_asset (asset_id),
  INDEX idx_docs_sub (subscription_id),
  CONSTRAINT fk_docs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_docs_asset FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE SET NULL,
  CONSTRAINT fk_docs_sub  FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reminders (
  id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id   INT UNSIGNED NOT NULL,
  kind      VARCHAR(20)  NOT NULL,    -- warranty|renewal|repair|custom|document
  asset_id  INT UNSIGNED NULL,
  subscription_id INT UNSIGNED NULL,
  title     VARCHAR(190) NOT NULL,
  event_date DATE NOT NULL,
  offsets_days VARCHAR(100) NOT NULL DEFAULT '30,14,7,3,1,0',
  is_done   TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  INDEX idx_rem_user (user_id, is_done, event_date),
  CONSTRAINT fk_rem_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_rem_asset FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
  CONSTRAINT fk_rem_sub   FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  reminder_id INT UNSIGNED NULL,
  kind        VARCHAR(20) NOT NULL,
  title       VARCHAR(190) NOT NULL,
  body        VARCHAR(500) NOT NULL DEFAULT '',
  dedup_key   VARCHAR(120) NOT NULL,               -- prevent duplicates
  is_read     TINYINT(1) NOT NULL DEFAULT 0,
  created_at  DATETIME NOT NULL,
  UNIQUE KEY uq_dedup (user_id, dedup_key),
  INDEX idx_notif_user (user_id, is_read),
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_notif_rem  FOREIGN KEY (reminder_id) REFERENCES reminders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_logs (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  action     VARCHAR(60)  NOT NULL,
  entity     VARCHAR(30)  NOT NULL DEFAULT '',
  entity_id  INT UNSIGNED NULL,
  detail     VARCHAR(255) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL,
  INDEX idx_act_user (user_id, created_at),
  CONSTRAINT fk_act_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS settings (
  user_id    INT UNSIGNED PRIMARY KEY,
  prefs_json TEXT NOT NULL DEFAULT '{}',
  updated_at DATETIME NOT NULL,
  CONSTRAINT fk_set_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
