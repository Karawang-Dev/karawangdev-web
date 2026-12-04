CREATE TABLE IF NOT EXISTS project_upvotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    voter_key TEXT NOT NULL,
    member_username TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(project_id, voter_key)
);

CREATE INDEX IF NOT EXISTS idx_project_upvotes_project ON project_upvotes(project_id);
