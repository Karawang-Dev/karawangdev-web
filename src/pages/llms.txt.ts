import type { APIRoute } from 'astro';
import { SITE_EMAIL, SITE_ORIGIN } from '../lib/site';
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

> Portal resmi komunitas IT Karawang (Karawang IT), wadah developer, engineer, dan pegiat open-source di Kabupaten Karawang, Jawa Barat, Indonesia.

- Website: ${SITE_ORIGIN}
- Email: ${SITE_EMAIL}
- GitHub Organization: https://github.com/karawangdev
- Source Repository: https://github.com/karawangdev/karawangdev-web (MIT License)
- Instagram: https://instagram.com/karawangdev
- LinkedIn: https://www.linkedin.com/company/karawangdev

## Statistik Ringkas
- Registered Members: ${memberCount}
- Official Open-Source Repos: ${officialProjects.length}
- Community Showcase Projects: ${memberProjects.length}
- Active Community Partners: ${partners.length}
- Active Official Upcoming Events: ${realUpcomingEvents.length}

## Halaman Utama
- [Home](${SITE_ORIGIN}/): Ringkasan komunitas, peta ekosistem developer Karawang, milestones, dan daftar partner.
- [Manifesto KarawangDev](${SITE_ORIGIN}/manifesto): Latar belakang, data makro Karawang (2,58 juta warga, 12 kawasan industri), dan alasan KarawangDev hadir.
- [Showcase Karya & Lab](${SITE_ORIGIN}/showcase): Direktori repo open-source resmi KarawangDev dan proyek karya anggota beserta peringkat upvote realtime.
- [Leaderboard Developer](${SITE_ORIGIN}/leaderboard): Peringkat builder berdasarkan kontribusi showcase dan aktivitas komunitas.
- [Events & Partner Agenda](${SITE_ORIGIN}/events): Jadwal meetup teknologi, agenda Community Partner, dan form pengajuan kolaborasi partner.
- [Devlog Feed](${SITE_ORIGIN}/feed): Micro-devlog harian developer Karawang ("Lagi Ngoprek Apa?").
- [Tech Jobs & Projects Board](${SITE_ORIGIN}/jobs): Papan lowongan IT dan proyek freelance terkurasi di Karawang & remote.
- [Milestones](${SITE_ORIGIN}/milestones): Metrik pertumbuhan komunitas KarawangDev secara transparan.
- [Changelog & Release Notes](${SITE_ORIGIN}/changelog): Catatan rilis fitur terbaru (Friday Ship Notes) website KarawangDev.
- [Link-in-Bio Hub (/tree)](${SITE_ORIGIN}/tree): Halaman ringkas tautan resmi komunitas untuk Instagram, LinkedIn, Developer Pass, dan Discord.

## Dokumen AI & Machine-Readable API
- [llms-full.txt](${SITE_ORIGIN}/llms-full.txt): Daftar detail proyek open-source, partner komunitas, profil member publik, dan jadwal event.
- [Community Ecosystem JSON API](${SITE_ORIGIN}/api/v1/community.json): Endpoint JSON publik read-only untuk mengambil data stats, showcase, leaderboard, partner, dan event.
- [OpenAPI 3.1 Spec](${SITE_ORIGIN}/openapi.json): Spesifikasi skema API publik KarawangDev.
- [Agent Card](${SITE_ORIGIN}/.well-known/agent-card.json): Manifest discovery kapabilitas portal untuk AI agent.

## Ekosistem Subdomain
- [Open Karawang](https://open.karawangdev.com/): Portal data terbuka & Civic REST API Kabupaten Karawang (30 kecamatan, 309 desa/kelurahan, GeoJSON, kawasan industri, BPS 2025).
- [Kara AI](https://ai.karawangdev.com/): Free AI API Gateway (OpenAI-compatible) & Playground untuk member komunitas IT & developer KarawangDev.
`;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=1800',
    },
  });
};
