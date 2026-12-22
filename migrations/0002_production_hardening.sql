-- Production hardening: server-side sessions, stronger logins, clean data keys.

-- Server-side sessions (only a hash of the cookie token is stored).
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

-- Login hardening.
ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN failed_logins INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN locked_until TEXT;

-- Normalise logins, then make them unique. If two accounts share an email or
-- phone, the older account keeps it (that is the one login matched before).
UPDATE users SET email = NULLIF(lower(trim(email)), '');
UPDATE users SET phone = NULLIF(replace(replace(trim(phone), ' ', ''), '-', ''), '');
UPDATE users SET phone = CASE
  WHEN phone LIKE '+91%' THEN substr(phone, 4)
  WHEN length(phone) = 12 AND phone LIKE '91%' THEN substr(phone, 3)
  WHEN length(phone) = 11 AND phone LIKE '0%' THEN substr(phone, 2)
  ELSE phone
END;
UPDATE users SET email = NULL
  WHERE email IS NOT NULL
    AND id NOT IN (SELECT MIN(id) FROM users WHERE email IS NOT NULL GROUP BY email);
UPDATE users SET phone = NULL
  WHERE phone IS NOT NULL
    AND id NOT IN (SELECT MIN(id) FROM users WHERE phone IS NOT NULL GROUP BY phone);
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email ON users(email) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_phone ON users(phone) WHERE phone IS NOT NULL;

-- Accounts created before this migration used weak, shared-salt hashes (and
-- often a shared default password), so they must choose a new password.
UPDATE users SET must_change_password = 1;

-- Uploaded photos were saved with a URL that never existed.
UPDATE pharmacies SET pharmacist_photo_url = replace(pharmacist_photo_url, '/api/upload/serve?', '/api/upload?')
  WHERE pharmacist_photo_url LIKE '/api/upload/serve?%';

-- A shop can hold several licences (for example Form 20 and Form 21).
ALTER TABLE pharmacies ADD COLUMN license_forms TEXT;
UPDATE pharmacies SET license_forms = license_form_type WHERE license_forms IS NULL;
UPDATE pharmacies SET subdomain = lower(trim(subdomain)), custom_domain = NULLIF(lower(trim(custom_domain)), '');

-- One stock row per brand + manufacturer (batches are summed).
ALTER TABLE medicines_stock ADD COLUMN import_id TEXT;
UPDATE medicines_stock SET brand_name = trim(brand_name), manufacturer = trim(manufacturer);
CREATE INDEX IF NOT EXISTS idx_stock_key_tmp ON medicines_stock(pharmacy_id, lower(brand_name), lower(manufacturer));
UPDATE medicines_stock SET
  quantity = (
    SELECT SUM(s.quantity) FROM medicines_stock s
    WHERE s.pharmacy_id = medicines_stock.pharmacy_id
      AND lower(s.brand_name) = lower(medicines_stock.brand_name)
      AND lower(s.manufacturer) = lower(medicines_stock.manufacturer)
  ),
  stock_status = CASE WHEN EXISTS (
    SELECT 1 FROM medicines_stock s
    WHERE s.pharmacy_id = medicines_stock.pharmacy_id
      AND lower(s.brand_name) = lower(medicines_stock.brand_name)
      AND lower(s.manufacturer) = lower(medicines_stock.manufacturer)
      AND s.stock_status = 'In Stock'
  ) THEN 'In Stock' ELSE 'Out of Stock' END
WHERE id IN (
  SELECT MAX(id) FROM medicines_stock
  GROUP BY pharmacy_id, lower(brand_name), lower(manufacturer)
  HAVING COUNT(*) > 1
);
DELETE FROM medicines_stock WHERE id NOT IN (
  SELECT MAX(id) FROM medicines_stock GROUP BY pharmacy_id, lower(brand_name), lower(manufacturer)
);
DROP INDEX IF EXISTS idx_stock_key_tmp;
CREATE UNIQUE INDEX IF NOT EXISTS uq_stock_item ON medicines_stock(pharmacy_id, lower(brand_name), lower(manufacturer));
CREATE INDEX IF NOT EXISTS idx_stock_pharmacy_brand ON medicines_stock(pharmacy_id, brand_name COLLATE NOCASE);
-- Covered by the indexes above; each extra index costs a D1 write per imported row.
DROP INDEX IF EXISTS idx_stock_pharmacy;
DROP INDEX IF EXISTS idx_stock_brand;
