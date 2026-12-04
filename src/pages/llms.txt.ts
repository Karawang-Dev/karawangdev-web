import type { APIRoute } from 'astro';
import {
  getActivePartners,
  getActiveProjects,
  getEvents,
  getMemberCount,
} from '../lib/db';

export const GET: APIRoute = async ({ locals }) => {
  const db = locals.runtime?.env?.DB;

  const [memberCount, officialProjects, memberProjects, partners, events] = db
    ? await Promise.all([
        getMemberCount(db),
        getActiveProjects(db, 'official'),
        getActiveProjects(db, 'member'),
        getActivePartners(db),
        getEvents(db),
      ])
    : [0, [], [], [], []];

  const realUpcomingEvents = events.filter((e) => e.status === 'upcoming' && Number(e.is_demo) === 0);

  const body = `# KarawangDev

> Portal resmi komunitas developer, engineer, dan pegiat open-source di Karawang, Indonesia.

- Website: https://karawangdev.my.id
- GitHub Organization: https://github.com/karawang-dev
- Source Repository: https://github.com/Karawang-Dev/karawangdev-web (MIT License)
- Instagram: https://instagram.com/karawangdev
- LinkedIn: https://www.linkedin.com/company/karawangdev

## Statistik Ringkas
- Registered Members: ${memberCount}
- Official Open-Source Repos: ${officialProjects.length}
- Community Showcase Projects: ${memberProjects.length}
- Active Community Partners: ${partners.length}
- Active Official Upcoming Events: ${realUpcomingEvents.length}

## Halaman Utama
- [Home](https://karawangdev.my.id/): Ringkasan komunitas, peta ekosistem developer Karawang, milestones, dan daftar partner.
- [Showcase Karya & Lab](https://karawangdev.my.id/showcase): Direktori repo open-source resmi KarawangDev dan proyek karya anggota beserta peringkat upvote realtime.
- [Leaderboard Developer](https://karawangdev.my.id/leaderboard): Peringkat builder berdasarkan kontribusi showcase dan aktivitas komunitas.
- [Events & Partner Agenda](https://karawangdev.my.id/events): Jadwal meetup teknologi, agenda Community Partner, dan form pengajuan kolaborasi partner.
- [Milestones](https://karawangdev.my.id/milestones): Metrik pertumbuhan komunitas KarawangDev secara transparan.

## Dokumen AI Lengkap
- [llms-full.txt](https://karawangdev.my.id/llms-full.txt): Daftar detail proyek open-source, partner komunitas, profil member publik, dan jadwal event.
`;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=1800',
    },
  });
};
