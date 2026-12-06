ALTER TABLE members ADD COLUMN referred_by_id INTEGER;
CREATE INDEX IF NOT EXISTS idx_members_referred_by ON members(referred_by_id);
