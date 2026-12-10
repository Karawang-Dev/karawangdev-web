import type { APIRoute } from 'astro';
import { SITE_ORIGIN } from '../lib/site';
import { getShowcaseTopicMeta } from '../lib/showcase';
import {
  getActivePartners,
  getActiveProjects,
  getBuilderLeaderboard,
  getEvents,
} from '../lib/db';

export const GET: APIRoute = async ({ locals }) => {
  const db = locals.runtime?.env?.DB;

  const [members, officialProjects, memberProjects, partners, events] = db
    ? await Promise.all([
        getBuilderLeaderboard(db),
        getActiveProjects(db, 'official'),
        getActiveProjects(db, 'member'),
        getActivePartners(db),
        getEvents(db),
      ])
    : [[], [], [], [], []];

  const officialLines =
    officialProjects.length > 0
      ? officialProjects
          .map((p) => `- **${p.name}** [${getShowcaseTopicMeta(p.topic).label}]: ${p.description} (${p.repo_url})`)
          .join('\n')
      : '- Belum ada proyek resmi tercatat.';

  const showcaseLines =
    memberProjects.length > 0
      ? memberProjects
          .map(
            (p) =>
              `- **${p.name}** [${getShowcaseTopicMeta(p.topic).label}] oleh @${p.author_username || 'member'}: ${p.description} (${p.repo_url})`
          )
          .join('\n')
      : '- Belum ada showcase member.';

  const partnerLines =
    partners.length > 0
      ? partners
          .map(
            (p) =>
              `- **${p.name}** [${p.category}]: ${p.description || 'Community Partner KarawangDev'}${p.website_url ? ` — ${p.website_url}` : ''}`
          )
          .join('\n')
      : '- Belum ada partner aktif terdaftar.';

  const eventLines =
    events.length > 0
      ? events
          .map((e) => {
            const tag = Number(e.is_demo) === 1 ? ' [DEMO/PLACEHOLDER]' : '';
            return `- **${e.title}** (${e.status}${tag}) — ${e.event_date} @ ${e.location}`;
          })
          .join('\n')
      : '- Belum ada agenda event.';

  const memberLines =
    members.length > 0
      ? members
          .slice(0, 30)
          .map(
            (m) =>
              `- **${m.name || m.username}** (@${m.username}) — ${m.role || 'Developer'} · ${m.zone || 'Karawang'} — ${SITE_ORIGIN}/u/${m.username}`
          )
          .join('\n')
      : '- Belum ada member terdaftar.';

  const body = `# KarawangDev — Full Ecosystem Index (llms-full.txt)

> Direktori lengkap komunitas IT Karawang (Karawang IT), developer lokal, dan proyek open-source di Kabupaten Karawang, Indonesia.
> Canonical URL: ${SITE_ORIGIN}
> Structured JSON API: ${SITE_ORIGIN}/api/v1/community.json
> OpenAPI Spec: ${SITE_ORIGIN}/openapi.json
> Agent Card: ${SITE_ORIGIN}/.well-known/agent-card.json
> Open Data Subdomain: https://open.karawangdev.com/
> Free AI Gateway Subdomain: https://ai.karawangdev.com/

## Proyek Resmi Open Source KarawangDev
${officialLines}

## Showcase Karya Member
${showcaseLines}

## Community Partners
${partnerLines}

## Agenda & Meetup
${eventLines}

## Direktori Member Aktif
${memberLines}
`;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=1800',
    },
  });
};
