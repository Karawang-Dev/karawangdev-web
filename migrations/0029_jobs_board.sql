-- Curated Karawang Tech Jobs & Freelance Project Board
CREATE TABLE IF NOT EXISTS community_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  posted_by_member_id INTEGER,
  title TEXT NOT NULL,
  company_name TEXT NOT NULL,
  job_type TEXT NOT NULL DEFAULT 'fulltime',
  work_mode TEXT NOT NULL DEFAULT 'onsite',
  location TEXT NOT NULL DEFAULT 'Karawang',
  salary_range TEXT,
  tech_stack TEXT,
  description TEXT NOT NULL,
  apply_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  expires_at TEXT NOT NULL DEFAULT (datetime('now', '+30 days')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (posted_by_member_id) REFERENCES members(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_community_jobs_status
  ON community_jobs(status, expires_at, id DESC);
