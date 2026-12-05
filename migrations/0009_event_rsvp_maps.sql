ALTER TABLE events ADD COLUMN event_format TEXT NOT NULL DEFAULT 'offline';
ALTER TABLE events ADD COLUMN venue_address TEXT;
ALTER TABLE events ADD COLUMN latitude REAL;
ALTER TABLE events ADD COLUMN longitude REAL;
ALTER TABLE events ADD COLUMN maps_url TEXT;
ALTER TABLE events ADD COLUMN quota INTEGER;
ALTER TABLE events ADD COLUMN duration_minutes INTEGER NOT NULL DEFAULT 120;
ALTER TABLE events ADD COLUMN speaker_name TEXT;
ALTER TABLE events ADD COLUMN rsvp_enabled INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS event_rsvps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    member_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'confirmed',
    ticket_code TEXT UNIQUE NOT NULL,
    note TEXT,
    attended INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(event_id, member_id)
);

CREATE INDEX IF NOT EXISTS idx_event_rsvps_event_status ON event_rsvps(event_id, status);
CREATE INDEX IF NOT EXISTS idx_event_rsvps_member ON event_rsvps(member_id);

UPDATE events
SET event_format = 'offline',
    venue_address = 'Kawasan Komersial Galuh Mas, Telukjambe Timur, Karawang 41361',
    latitude = -6.3228,
    longitude = 107.2896,
    quota = 40,
    duration_minutes = 150,
    speaker_name = 'Tim Engineering KarawangDev'
WHERE slug = 'meetup-12-edge-computing';

UPDATE events
SET event_format = 'online',
    venue_address = 'Discord Server KarawangDev (Voice & Stage Channel)',
    latitude = NULL,
    longitude = NULL,
    quota = 100,
    duration_minutes = 120,
    speaker_name = 'Maintainer Karawang-Dev'
WHERE slug = 'workshop-open-source-pertama';

UPDATE events
SET event_format = 'offline',
    venue_address = 'Jl. HS. Ronggo Waluyo, Telukjambe Timur, Karawang 41361',
    latitude = -6.3235,
    longitude = 107.3065,
    quota = 35,
    duration_minutes = 120,
    speaker_name = 'KarawangDev Core'
WHERE slug = 'meetup-11-typescript-api';
