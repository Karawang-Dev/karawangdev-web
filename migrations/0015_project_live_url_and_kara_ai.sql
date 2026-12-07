ALTER TABLE projects ADD COLUMN live_url TEXT;

UPDATE projects
SET live_url = 'https://open.karawangdev.com'
WHERE slug = 'open-karawang';

UPDATE projects
SET live_url = 'https://kos.karawangdev.com'
WHERE slug = 'kos-karawang';

UPDATE projects
SET live_url = 'https://karawangdev.com'
WHERE slug = 'karawangdev-web';

INSERT INTO projects (name, slug, description, repo_url, live_url, tech_stack, is_active, category)
VALUES (
  'kara-ai',
  'kara-ai',
  'AI Gateway gratis kompatibel OpenAI (/v1) & Playground berbasis Cloudflare Workers AI dengan autentikasi API key KarawangDev.',
  'https://github.com/Karawang-Dev/Kara-ai',
  'https://ai.karawangdev.com',
  'Cloudflare Workers AI,Pages Functions,D1,OpenAI API',
  1,
  'official'
)
ON CONFLICT(slug) DO UPDATE SET
  name = excluded.name,
  description = excluded.description,
  repo_url = excluded.repo_url,
  live_url = excluded.live_url,
  tech_stack = excluded.tech_stack,
  is_active = excluded.is_active,
  category = excluded.category;
