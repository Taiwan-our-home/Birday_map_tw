-- 免費電子報訂閱名單（Van 2027-01-01：可選、不強迫）。
-- 只存 Email＋生日月份（選填）；退訂 token 只存 SHA-256 hash。
-- Worker 首次訂閱時也會 CREATE TABLE IF NOT EXISTS，兩邊保持一致。
CREATE TABLE IF NOT EXISTS subscribers (
  email TEXT PRIMARY KEY,
  birth_month INTEGER,
  status TEXT NOT NULL DEFAULT 'active',
  token_hash TEXT NOT NULL,
  consent_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'birday-map'
);
