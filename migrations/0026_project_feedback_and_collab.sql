-- Add Open Collab fields to projects and Builder Feedback table
ALTER TABLE projects ADD COLUMN collab_open INTEGER NOT NULL DEFAULT 0;
ALTER TABLE projects ADD COLUMN collab_roles TEXT;
ALTER TABLE projects ADD COLUMN collab_note TEXT;

CREATE TABLE IF NOT EXISTS project_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  member_id INTEGER NOT NULL,
  tag TEXT NOT NULL DEFAULT 'praise',
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_project_feedback_project
  ON project_feedback(project_id, id DESC);
