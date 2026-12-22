-- UP FSDA Pharmacy Compliance: base schema (Cloudflare D1 / SQLite).
-- Safe to run on databases that were created from the old schema.sql.

CREATE TABLE IF NOT EXISTS pharmacies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  subdomain TEXT NOT NULL UNIQUE,
  custom_domain TEXT UNIQUE,
  -- Drug Licence & Premises Details (Compliance #2)
  drug_license_no TEXT NOT NULL,
  license_form_type TEXT DEFAULT '21' CHECK(license_form_type IN ('20', '21', '20B', '21B')),
  license_issue_date TEXT,
  license_expiry_date TEXT,
  license_holder_name TEXT NOT NULL,
  proprietor_name TEXT,
  proprietor_designation TEXT DEFAULT 'Proprietor',
  address TEXT NOT NULL,
  licensed_premises_type TEXT DEFAULT 'Retail' CHECK(licensed_premises_type IN ('Retail', 'Wholesale', 'Hospital', 'Dispensing')),
  -- Pharmacist Credentials (Compliance #3)
  pharmacist_name TEXT NOT NULL,
  pharmacist_qualification TEXT,
  pharmacist_reg_no TEXT NOT NULL,
  pharmacist_council TEXT DEFAULT 'UPPC',
  pharmacist_photo_url TEXT,
  pharmacist_duty_start TEXT DEFAULT '09:00',
  pharmacist_duty_end TEXT DEFAULT '21:00',
  pharmacist_duty_days TEXT DEFAULT 'Mon-Sat',
  -- Assets
  logo_url TEXT,
  -- Operations
  is_hospital INTEGER DEFAULT 0,
  import_preset TEXT,
  last_stock_updated_at TEXT,
  status TEXT DEFAULT 'active' CHECK(status IN ('active', 'paused')),
  plan TEXT DEFAULT 'subdomain' CHECK(plan IN ('subdomain', 'dedicated')),
  compliance_verified INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS medicines_stock (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pharmacy_id INTEGER NOT NULL,
  brand_name TEXT NOT NULL,
  generic_name TEXT,
  generic_salt TEXT,
  manufacturer TEXT NOT NULL,
  stock_status TEXT DEFAULT 'In Stock' CHECK(stock_status IN ('In Stock', 'Out of Stock')),
  quantity INTEGER DEFAULT 0,
  mrp REAL,
  ptr REAL,
  ptc REAL,
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (pharmacy_id) REFERENCES pharmacies(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pharmacy_id INTEGER,
  email TEXT,
  phone TEXT,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'owner' CHECK(role IN ('owner', 'superadmin')),
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (pharmacy_id) REFERENCES pharmacies(id) ON DELETE SET NULL
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_pharmacies_subdomain ON pharmacies(subdomain);
CREATE INDEX IF NOT EXISTS idx_pharmacies_custom_domain ON pharmacies(custom_domain);
CREATE INDEX IF NOT EXISTS idx_pharmacies_status ON pharmacies(status);
CREATE INDEX IF NOT EXISTS idx_stock_pharmacy ON medicines_stock(pharmacy_id);
CREATE INDEX IF NOT EXISTS idx_stock_brand ON medicines_stock(brand_name);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
CREATE INDEX IF NOT EXISTS idx_users_pharmacy ON users(pharmacy_id);
