export const MIGRATIONS: { id: number; sql: string }[] = [
  {
    id: 1,
    sql: `
CREATE TABLE entity (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  tax_id TEXT NOT NULL,
  law49_regime INTEGER NOT NULL DEFAULT 1 CHECK (law49_regime IN (0,1)),
  address TEXT NOT NULL,
  iban TEXT NOT NULL,
  bizum_phone TEXT,
  contact_email TEXT NOT NULL
);

CREATE TABLE donor (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('PERSON','COMPANY')),
  full_name TEXT NOT NULL,
  tax_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  address TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'es',
  created_at TEXT NOT NULL,
  erased_at TEXT
);

CREATE TABLE donation (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  donor_id INTEGER NOT NULL REFERENCES donor(id),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  currency TEXT NOT NULL DEFAULT 'EUR',
  method TEXT NOT NULL CHECK (method IN ('TRANSFER','BIZUM','GOOGLE_PAY','APPLE_PAY')),
  status TEXT NOT NULL CHECK (status IN ('PENDING','COMPLETED','FAILED','REFUNDED')),
  recurrence TEXT NOT NULL DEFAULT 'NONE' CHECK (recurrence IN ('NONE','MONTHLY','YEARLY')),
  reference TEXT NOT NULL UNIQUE,
  public_token TEXT NOT NULL UNIQUE,
  provider_ref TEXT,
  donated_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_donation_donor ON donation(donor_id);

CREATE TABLE certificate (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('SINGLE','ANNUAL')),
  donor_id INTEGER NOT NULL REFERENCES donor(id),
  donation_id INTEGER UNIQUE REFERENCES donation(id),
  year INTEGER,
  verify_code TEXT NOT NULL UNIQUE,
  access_token TEXT NOT NULL UNIQUE,
  issued_at TEXT NOT NULL
);

CREATE TABLE consent_record (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject_type TEXT NOT NULL,
  subject_id INTEGER NOT NULL,
  purpose TEXT NOT NULL,
  document_version TEXT NOT NULL,
  accepted_at TEXT NOT NULL
);

CREATE TABLE volunteer_application (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  sport TEXT NOT NULL,
  city TEXT NOT NULL,
  availability TEXT NOT NULL,
  experience TEXT,
  status TEXT NOT NULL DEFAULT 'NEW',
  created_at TEXT NOT NULL
);

CREATE TABLE contact_message (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NEW',
  created_at TEXT NOT NULL
);

CREATE TABLE team_request (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL,
  sport TEXT NOT NULL,
  city TEXT NOT NULL,
  need TEXT NOT NULL,
  amount_cents INTEGER,
  status TEXT NOT NULL DEFAULT 'NEW',
  created_at TEXT NOT NULL
);

CREATE TABLE admin_user (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL
);

CREATE TABLE data_request (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  donor_id INTEGER REFERENCES donor(id),
  email TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('ACCESS','EXPORT','ERASE')),
  status TEXT NOT NULL DEFAULT 'NEW',
  created_at TEXT NOT NULL
);

CREATE TABLE sequence (
  name TEXT PRIMARY KEY,
  value INTEGER NOT NULL
);
`,
  },
  {
    id: 2,
    // Model 182 data (split surnames, province), data-sharing consent, donation purpose,
    // volunteer vetting data and workshop sign-ups.
    sql: `
ALTER TABLE donor ADD COLUMN given_name TEXT;
ALTER TABLE donor ADD COLUMN surname1 TEXT;
ALTER TABLE donor ADD COLUMN surname2 TEXT;
ALTER TABLE donor ADD COLUMN province_code TEXT;
ALTER TABLE donor ADD COLUMN share_data INTEGER NOT NULL DEFAULT 0 CHECK (share_data IN (0,1));
ALTER TABLE donation ADD COLUMN purpose TEXT NOT NULL DEFAULT 'GENERAL';
ALTER TABLE entity ADD COLUMN contact_person TEXT;
ALTER TABLE entity ADD COLUMN contact_phone TEXT;
ALTER TABLE volunteer_application ADD COLUMN tax_id TEXT;
ALTER TABLE volunteer_application ADD COLUMN birth_date TEXT;
ALTER TABLE volunteer_application ADD COLUMN qualification TEXT;
ALTER TABLE volunteer_application ADD COLUMN qualification_detail TEXT;
ALTER TABLE volunteer_application ADD COLUMN share_data INTEGER NOT NULL DEFAULT 0 CHECK (share_data IN (0,1));
CREATE TABLE workshop_signup (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workshop TEXT NOT NULL,
  guardian_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  child_age INTEGER NOT NULL CHECK (child_age BETWEEN 3 AND 18),
  status TEXT NOT NULL DEFAULT 'NEW',
  created_at TEXT NOT NULL
);
`,
  },
];

