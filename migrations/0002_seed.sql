INSERT OR IGNORE INTO events (title, slug, description, event_date, location, registration_url, status) VALUES
  (
    'KarawangDev Meetup #12: Edge Computing & Cloudflare D1',
    'meetup-12-edge-computing',
    'Membahas arsitektur web modern di edge menggunakan Astro, Cloudflare Workers, dan SQLite D1 tanpa biaya server mahal.',
    '2026-12-20T13:00:00+07:00',
    'Co-Working Space Galuh Mas, Karawang',
    'https://github.com/karawang-dev',
    'upcoming'
  ),
  (
    'Workshop: Kontribusi Open Source Pertama Anda',
    'workshop-open-source-pertama',
    'Sesi praktik langsung membuat Pull Request, code review, dan berkolaborasi di repositori komunitas KarawangDev.',
    '2027-01-10T09:30:00+07:00',
    'Online (Discord KarawangDev)',
    'https://github.com/karawang-dev',
    'upcoming'
  ),
  (
    'KarawangDev Meetup #11: TypeScript & API Design',
    'meetup-11-typescript-api',
    'Diskusi santai mengenai type-safety end-to-end dan praktik terbaik merancang REST API.',
    '2026-11-15T13:00:00+07:00',
    'Unsika Tech Hub, Karawang',
    NULL,
    'completed'
  );

INSERT OR IGNORE INTO projects (name, slug, description, repo_url, tech_stack, is_active) VALUES
  (
    'open-karawang',
    'open-karawang',
    'Repositori data terbuka dan direktori sumber daya publik untuk ekosistem teknologi di Karawang.',
    'https://github.com/karawang-dev/open-karawang',
    'TypeScript,JSON,Open Data',
    1
  ),
  (
    'kos-karawang',
    'kos-karawang',
    'Platform pencarian dan direktori informasi kos-kosan di sekitar kawasan industri dan kampus Karawang.',
    'https://github.com/karawang-dev/kos-karawang',
    'TypeScript,Web,Community',
    1
  ),
  (
    'karawangdev-web',
    'karawangdev-web',
    'Portal resmi komunitas KarawangDev dengan autentikasi GitHub OAuth dan Cloudflare D1.',
    'https://github.com/karawang-dev/karawangdev-web',
    'Astro,Tailwind CSS,Cloudflare D1',
    1
  );
