-- Add builder availability status for talent directory filtering
ALTER TABLE members ADD COLUMN availability TEXT NOT NULL DEFAULT '';
