import type { APIRoute } from 'astro';
import { getCommunityPulse, getEvents, getRankedMemberProjects } from '../lib/db';
import { getShowcaseTopicMeta } from '../lib/showcase';
import { SITE_ORIGIN } from '../lib/site';

const LOCAL_ROASTS = [
  'Deploy jam 5 sore hari Jumat dekat Galuh Mas = uji nyali level senior.',
  'Macet exit tol Karawang Timur masih kalah berat sama folder node_modules kamu.',
  'Bilangnya "cuma refactor sebentar", tahu-tahu 47 file berubah tanpa test.',
  'Nulis "// TODO: rapihin nanti" dari 2024, sekarang masih nongkrong di main.',
  'Bug bukan hilang, dia cuma nunggu jadwal live demo meetup.',
];

export const GET: APIRoute = async ({ request, url, locals }) => {
  const db = locals.runtime?.env?.DB;
  const ua = (request.headers.get('user-agent') || '').toLowerCase();
  const forcePlain = url.searchParams.get('plain') === '1' || url.searchParams.get('ansi') === '0';
  const forceAnsi = url.searchParams.get('ansi') === '1';
  const isCliUa =
    ua.includes('curl') ||
    ua.includes('httpie') ||
    ua.includes('wget') ||
    ua.includes('fetch') ||
    ua.includes('powershell') ||
    ua.includes('go-http') ||
    ua.includes('python');

  const useAnsi = !forcePlain && (forceAnsi || isCliUa);

  const c = (code: string, text: string) => (useAnsi ? `\x1b[${code}m${text}\x1b[0m` : text);
  const green = (t: string) => c('1;32', t);
  const cyan = (t: string) => c('36', t);
  const amber = (t: string) => c('1;33', t);
  const dim = (t: string) => c('2', t);
  const bold = (t: string) => c('1', t);

  const [pulse, projects, events] = db
    ? await Promise.all([getCommunityPulse(db), getRankedMemberProjects(db, ''), getEvents(db)])
    : [
        {
          memberCount: 0,
          projectCount: 0,
          totalUpvotes: 0,
          publishedPagesCount: 0,
          upcomingEventsCount: 0,
          currentShiftLabel: 'KARAWANG // WIB',
          shifts: [],
          topTopics: [],
          topStacks: [],
        },
        [],
        [],
      ];

  const top3 = projects.slice(0, 3);
  const nextEvent = events.find((e) => e.status === 'upcoming' && Number(e.is_demo) === 0) ?? events[0] ?? null;
  const roast = LOCAL_ROASTS[Math.floor(Math.random() * LOCAL_ROASTS.length)];

  const lines: string[] = [
    '',
    green('  _  __                                         ___          '),
    green(' | |/ /__ _ _ __ __ ___      ____ _ _ __   __ _|   \\ _____ __'),
    green(" | ' </ _` | '__/ _` \\ \\ /\\ / / _` | '_ \\ / _` | |) / -_) V /"),
    green(' |_|\\_\\__,_|_|  \\__,_|\\ V  V /\\__,_|_| |_|\\__, |___/\\___|\\_/ '),
    green('                                          |___/              '),
    `  ${bold('KarawangDev')} ${dim('— Kolektif Developer & Open-Source Karawang')} ${dim('(-6.30S, 107.30E)')}`,
    '',
    `  ${cyan('ECOSYSTEM PULSE')}`,
    `  • Members     : ${bold(String(pulse.memberCount))} builders`,
    `  • Projects    : ${bold(String(pulse.projectCount))} repos (${pulse.publishedPagesCount} /p/ landing pages · ▲ ${pulse.totalUpvotes} upvotes)`,
    `  • Shift Aktif : ${amber(pulse.currentShiftLabel)}`,
    ...(pulse.topStacks.length > 0
      ? [`  • Top Stack   : ${pulse.topStacks.slice(0, 4).map((s) => `${s.name} (${s.count})`).join(', ')}`]
      : []),
    '',
    `  ${cyan('TOP 3 SHOWCASE')}`,
    ...(top3.length > 0
      ? top3.map((p, idx) => {
          const rank = `#0${idx + 1}`;
          const topic = getShowcaseTopicMeta(p.topic).label;
          const targetUrl = p.landing_slug
            ? `${SITE_ORIGIN}/p/${p.landing_slug}`
            : p.repo_url;
          return `  ${amber(rank)} ${bold(p.name)} ${dim(`[${topic}]`)} — ▲ ${p.upvotes} by @${p.author_username || 'member'}\n      ${dim(targetUrl)}`;
        })
      : [`  ${dim('Belum ada project showcase aktif.')}`]),
    '',
    `  ${cyan('MEETUP BERIKUTNYA')}`,
    ...(nextEvent
      ? [
          `  • ${bold(nextEvent.title)} (${nextEvent.event_format.toUpperCase()})`,
          `    ${nextEvent.event_date} @ ${nextEvent.location}`,
          `    RSVP: ${cyan(`${SITE_ORIGIN}/events`)}`,
        ]
      : [`  • Pantau jadwal terbaru di ${cyan(`${SITE_ORIGIN}/events`)}`]),
    '',
    `  ${amber('DEV ROAST')} ${dim('—')} "${roast}"`,
    '',
    `  ${dim('Explore:')} ${SITE_ORIGIN}/showcase  ${dim('|')}  ${SITE_ORIGIN}/leaderboard  ${dim('|')}  ${SITE_ORIGIN}/api/v1/community.json`,
    '',
  ];

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
    },
  });
};
