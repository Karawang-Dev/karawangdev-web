ALTER TABLE web_releases ADD COLUMN source_commit TEXT;

UPDATE web_releases
SET source_commit = '7ec5474'
WHERE version = 'v2.4.0' AND source_commit IS NULL;
