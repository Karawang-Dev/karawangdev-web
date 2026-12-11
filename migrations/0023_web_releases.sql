CREATE TABLE IF NOT EXISTS web_releases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  version TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  highlights TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'feature',
  cta_label TEXT,
  cta_url TEXT,
  status TEXT NOT NULL DEFAULT 'queued',
  published_at TEXT,
  discord_announced_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_web_releases_status_published
  ON web_releases(status, published_at DESC, id DESC);

INSERT INTO web_releases (
  version, title, summary, highlights, category, cta_label, cta_url, status, published_at, discord_announced_at
)
SELECT
  'v2.3.0',
  'Hosted Project Landing Pages (/p/[slug]) & GitHub README Sync',
  'Member showcase kini bisa membuat halaman landing khusus untuk project mereka yang otomatis sinkron dengan README GitHub, lengkap dengan gambar dan diagram Mermaid.',
  'Halaman /p/[slug] langsung dari GitHub README' || char(10) || 'Render diagram Mermaid & gambar relatif repo otomatis' || char(10) || 'Editor terpadu di /settings dengan live preview',
  'feature',
  'Buka Showcase',
  '/showcase',
  'published',
  '2026-12-04 10:00:00',
  '2026-12-04 10:00:00'
WHERE NOT EXISTS (SELECT 1 FROM web_releases WHERE version = 'v2.3.0');

INSERT INTO web_releases (
  version, title, summary, highlights, category, cta_label, cta_url, status, published_at, discord_announced_at
)
SELECT
  'v2.4.0',
  'Dynamic PNG OG Cards, curl /hello, Event Check-In & Dev Pulse',
  'Ekosistem developer KarawangDev diperkaya dengan endpoint terminal curl /hello, kartu OG PNG dinamis per profil & project, self check-in venue event, serta Community Dev Pulse.',
  'Terminal endpoint GET /hello untuk curl/CLI' || char(10) || 'Dynamic PNG Open Graph cards untuk profil & landing project' || char(10) || 'Kode self check-in meetup & achievement badges di profil' || char(10) || 'Dev Pulse statistik coding shift & top stack Karawang',
  'feature',
  'Lihat Milestones',
  '/milestones',
  'published',
  '2026-12-11 03:30:00',
  '2026-12-11 03:30:00'
WHERE NOT EXISTS (SELECT 1 FROM web_releases WHERE version = 'v2.4.0');
