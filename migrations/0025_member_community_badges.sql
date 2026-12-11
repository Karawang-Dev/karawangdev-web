-- Store admin-granted community role badges (e.g. founder,core_team,speaker,maintainer)
ALTER TABLE members ADD COLUMN community_badges TEXT NOT NULL DEFAULT '';
