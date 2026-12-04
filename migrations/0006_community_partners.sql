CREATE TABLE IF NOT EXISTS community_partners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    logo_url TEXT,
    website_url TEXT,
    category TEXT NOT NULL DEFAULT 'community',
    description TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS partner_applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    organization_name TEXT NOT NULL,
    contact_name TEXT NOT NULL,
    contact_handle TEXT NOT NULL,
    website_url TEXT,
    category TEXT NOT NULL DEFAULT 'community',
    notes TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

ALTER TABLE events ADD COLUMN partner_id INTEGER REFERENCES community_partners(id);

CREATE INDEX IF NOT EXISTS idx_community_partners_active ON community_partners(is_active);
CREATE INDEX IF NOT EXISTS idx_events_partner ON events(partner_id);
