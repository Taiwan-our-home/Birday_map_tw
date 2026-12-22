-- 匿名流量統計聚合計數：依日期／事件／品牌累計次數，不存 IP、不存個人資料。
-- Worker 首次寫入時也會 CREATE TABLE IF NOT EXISTS，這份 migration 是給
-- wrangler d1 migrations apply 與後台查詢用的正式定義，兩邊保持一致。
CREATE TABLE IF NOT EXISTS event_counts (
  day TEXT NOT NULL,
  event TEXT NOT NULL,
  brand TEXT NOT NULL DEFAULT '',
  dim TEXT NOT NULL DEFAULT '',
  dim2 TEXT NOT NULL DEFAULT '',
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event, brand, dim, dim2)
);
