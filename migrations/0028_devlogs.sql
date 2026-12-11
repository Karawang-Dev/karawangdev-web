-- Micro-devlog / weekly ship feed ("Lagi ngoprek apa?")
CREATE TABLE IF NOT EXISTS devlogs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  project_id INTEGER,
  mood TEXT NOT NULL DEFAULT 'shipping',
  location TEXT,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_devlogs_created ON devlogs(id DESC);
CREATE INDEX IF NOT EXISTS idx_devlogs_member ON devlogs(member_id, id DESC);
