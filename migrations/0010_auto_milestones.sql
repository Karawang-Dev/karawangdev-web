CREATE TABLE IF NOT EXISTS community_milestones (
  key TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  threshold INTEGER NOT NULL,
  title TEXT NOT NULL,
  achieved_at TEXT NOT NULL DEFAULT (datetime('now')),
  reached_value INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_community_milestones_cat_threshold
  ON community_milestones(category, threshold);
