CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY,
  payload_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  brief TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sending', 'sent', 'failed', 'uncertain')),
  delivery_error TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS enquiries_created ON enquiries(created_at);
CREATE TABLE IF NOT EXISTS enquiry_tokens (hash TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS enquiry_tokens_expiry ON enquiry_tokens(expires);
CREATE TABLE IF NOT EXISTS enquiry_limits (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS enquiry_limits_expiry ON enquiry_limits(expires);
