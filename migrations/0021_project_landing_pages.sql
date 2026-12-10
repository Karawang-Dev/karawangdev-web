CREATE TABLE IF NOT EXISTS project_pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  preset TEXT NOT NULL DEFAULT 'cli',
  accent TEXT NOT NULL DEFAULT 'emerald',
  tagline TEXT,
  install_cmd TEXT,
  cta_label TEXT,
  cta_url TEXT,
  hero_image_url TEXT,
  terminal_preview TEXT,
  highlights_json TEXT,
  show_readme INTEGER NOT NULL DEFAULT 1,
  readme_markdown TEXT,
  latest_version TEXT,
  release_url TEXT,
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_project_pages_slug ON project_pages(LOWER(slug), is_published);
CREATE INDEX IF NOT EXISTS idx_project_pages_project ON project_pages(project_id, is_published);
