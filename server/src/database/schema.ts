export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('vendor', 'staff')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS vendor_records (
  id TEXT PRIMARY KEY,
  vendor_id TEXT NOT NULL,
  packet_id TEXT,
  source_type TEXT NOT NULL DEFAULT 'manual',
  raw_text TEXT NOT NULL,
  company_name TEXT,
  contact_name TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  service_category TEXT CHECK (
    service_category IS NULL OR service_category IN ('HVAC', 'Cleaning', 'Landscaping')
  ),
  service_area TEXT,
  serves_harbor_island INTEGER NOT NULL DEFAULT 0 CHECK (serves_harbor_island IN (0, 1)),
  availability TEXT,
  emergency_availability TEXT,
  preferred_language TEXT,
  rates_effective_date TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'pending_review', 'approved', 'rejected')
  ),
  ai_source TEXT NOT NULL DEFAULT 'manual' CHECK (
    ai_source IN ('live', 'fixture', 'manual')
  ),
  prompt_version TEXT,
  ai_flags_json TEXT NOT NULL DEFAULT '[]',
  approved_by TEXT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pricing_items (
  id TEXT PRIMARY KEY,
  vendor_record_id TEXT NOT NULL REFERENCES vendor_records(id) ON DELETE CASCADE,
  service_label TEXT NOT NULL,
  basis TEXT NOT NULL CHECK (
    basis IN ('hourly', 'per_visit', 'starting_at', 'quote_required')
  ),
  amount_cents INTEGER,
  amount_max_cents INTEGER,
  minimum_note TEXT,
  qualifier_note TEXT,
  source_excerpt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS credentials (
  id TEXT PRIMARY KEY,
  vendor_record_id TEXT NOT NULL REFERENCES vendor_records(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('insurance', 'license')),
  reference_code TEXT,
  expires_on TEXT,
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (
    verification_status IN ('unverified', 'verified', 'rejected')
  ),
  verified_by TEXT,
  verified_at TEXT,
  claim_text TEXT,
  source_excerpt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS corrections (
  id TEXT PRIMARY KEY,
  vendor_record_id TEXT NOT NULL REFERENCES vendor_records(id) ON DELETE CASCADE,
  field_name TEXT NOT NULL,
  original_suggestion TEXT,
  corrected_value TEXT NOT NULL,
  source_excerpt TEXT,
  reason TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;
