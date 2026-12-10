ALTER TABLE projects ADD COLUMN topic TEXT NOT NULL DEFAULT 'other';

CREATE INDEX IF NOT EXISTS idx_projects_topic_active ON projects(topic, is_active);

-- Backfill known official & member showcase projects
UPDATE projects SET topic = 'ai' WHERE LOWER(name) IN ('kara-ai', 'pi-interactive-subagents', 'bitnet-web');
UPDATE projects SET topic = 'web' WHERE LOWER(name) IN ('karawangdev-web', 'kos-karawang', 'open-karawang', 'auth-go');
UPDATE projects SET topic = 'game' WHERE LOWER(name) IN ('cozy-karhutla-gd');
UPDATE projects SET topic = 'iot' WHERE LOWER(name) IN ('nexusbus', 'esp32-wake-on-lan-remote', 'flyleaf');
UPDATE projects SET topic = 'cli' WHERE LOWER(name) IN ('pi-sonarqube', 'run-cli');
UPDATE projects SET topic = 'apps' WHERE LOWER(name) IN ('yan', 'pustaka', 'device_wrapper');

-- Heuristic auto-categorization fallback for any remaining rows still at 'other'
UPDATE projects
SET topic = CASE
  WHEN LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*godot*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*gdscript*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*game*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*unity*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*webgl*'
    THEN 'game'
  WHEN LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*esp32*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*arduino*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*modbus*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*mqtt*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*firmware*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*iot*'
    THEN 'iot'
  WHEN LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*subagent*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*llm*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*openai*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*chatbot*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*agent*'
    THEN 'ai'
  WHEN LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*cli*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*terminal*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*extension*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*devtools*'
    THEN 'cli'
  WHEN LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*macos*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*swift*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*flutter*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*android*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*dart*'
    THEN 'apps'
  WHEN LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*web*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*api*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*astro*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*react*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*backend*'
    OR LOWER(name || ' ' || COALESCE(description, '') || ' ' || COALESCE(tech_stack, '')) GLOB '*frontend*'
    THEN 'web'
  ELSE 'other'
END
WHERE topic = 'other';
