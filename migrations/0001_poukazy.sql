-- Dárkové poukazy na přednášku (vánoční akce 2026)

CREATE TABLE orders (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  public_token     TEXT    NOT NULL UNIQUE,          -- odkaz na stránku s platebními údaji
  vs               TEXT    NOT NULL UNIQUE,          -- variabilní symbol, např. 26120347
  buyer_name       TEXT    NOT NULL,
  buyer_email      TEXT    NOT NULL,
  quantity         INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 10),
  amount_czk       INTEGER NOT NULL,
  dedication       TEXT    NOT NULL DEFAULT '',
  status           TEXT    NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
  consent_at       TEXT    NOT NULL,
  created_at       TEXT    NOT NULL,                 -- ISO 8601 UTC
  paid_at          TEXT,
  vouchers_sent_at TEXT,
  send_count       INTEGER NOT NULL DEFAULT 0,
  last_send_error  TEXT
);

CREATE INDEX orders_status_created ON orders (status, created_at);

CREATE TABLE vouchers (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id       INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  code           TEXT    NOT NULL UNIQUE,            -- např. CH-7K3M-Q9
  recipient_name TEXT    NOT NULL,
  position       INTEGER NOT NULL,                   -- pořadí v objednávce (1..n)
  used_at        TEXT
);

CREATE INDEX vouchers_order ON vouchers (order_id);
