-- Add venue self-check-in code to events for attendee confirmation stamps
ALTER TABLE events ADD COLUMN checkin_code TEXT;

UPDATE events
SET checkin_code = UPPER(SUBSTR(REPLACE(slug, '-', ''), 1, 6)) || '-' || printf('%02d', id)
WHERE checkin_code IS NULL;
