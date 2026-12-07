-- Sync GitHub organization rename: Karawang-Dev / karawang-dev -> karawangdev

UPDATE projects
SET repo_url = 'https://github.com/karawangdev/open-karawang'
WHERE slug = 'open-karawang';

UPDATE projects
SET repo_url = 'https://github.com/karawangdev/kos-karawang'
WHERE slug = 'kos-karawang';

UPDATE projects
SET repo_url = 'https://github.com/karawangdev/karawangdev-web'
WHERE slug = 'karawangdev-web';

UPDATE projects
SET repo_url = 'https://github.com/karawangdev/Kara-ai'
WHERE slug = 'kara-ai';

UPDATE events
SET registration_url = 'https://github.com/karawangdev',
    speaker_name = 'Maintainer KarawangDev'
WHERE slug = 'workshop-open-source-pertama';
