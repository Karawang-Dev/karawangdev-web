ALTER TABLE projects ADD COLUMN category TEXT NOT NULL DEFAULT 'official';
ALTER TABLE projects ADD COLUMN author_username TEXT;
ALTER TABLE projects ADD COLUMN author_avatar TEXT;
