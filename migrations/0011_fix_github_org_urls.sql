UPDATE projects
SET repo_url = 'https://github.com/karawang-dev/open-karawang'
WHERE slug = 'open-karawang'
   OR repo_url = 'https://github.com/KarawangDev/open-karawang';

UPDATE projects
SET repo_url = 'https://github.com/karawang-dev/kos-karawang'
WHERE slug = 'kos-karawang'
   OR repo_url = 'https://github.com/KarawangDev/kos-karawang';

UPDATE projects
SET repo_url = 'https://github.com/karawang-dev/karawangdev-web'
WHERE slug = 'karawangdev-web'
   OR repo_url = 'https://github.com/KarawangDev';

UPDATE events
SET registration_url = 'https://github.com/karawang-dev'
WHERE registration_url = 'https://github.com/KarawangDev';
