CREATE INDEX IF NOT EXISTS idx_projects_active_cat_id ON projects(is_active, category, id DESC);
CREATE INDEX IF NOT EXISTS idx_projects_author_active ON projects(LOWER(author_username), is_active);
CREATE INDEX IF NOT EXISTS idx_project_upvotes_member ON project_upvotes(LOWER(member_username));
CREATE INDEX IF NOT EXISTS idx_members_username_lower ON members(LOWER(username));
