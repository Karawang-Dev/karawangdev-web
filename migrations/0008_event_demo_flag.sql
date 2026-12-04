ALTER TABLE events ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 0;

UPDATE events
SET is_demo = 1
WHERE slug IN (
  'meetup-12-edge-computing',
  'workshop-open-source-pertama',
  'meetup-11-typescript-api'
);
