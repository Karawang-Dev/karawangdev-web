import type { APIRoute } from 'astro';
import { getPublishedProjectPageSlugs } from '../lib/db';
import { SITE_ORIGIN } from '../lib/site';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toIsoDate(raw: string | null | undefined): string {
  if (!raw) return new Date().toISOString().split('T')[0];
  const parsed = new Date(raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`);
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString().split('T')[0];
  return parsed.toISOString().split('T')[0];
}

export const GET: APIRoute = async ({ locals }) => {
  const db = locals.runtime?.env?.DB;
  const today = new Date().toISOString().split('T')[0];

  const staticRoutes = [
    { path: '/', changefreq: 'daily', priority: '1.0', lastmod: today, image: `${SITE_ORIGIN}/og-cover.png` },
    { path: '/manifesto', changefreq: 'monthly', priority: '0.8', lastmod: today, image: null },
    { path: '/showcase', changefreq: 'daily', priority: '0.9', lastmod: today, image: null },
    { path: '/leaderboard', changefreq: 'daily', priority: '0.8', lastmod: today, image: null },
    { path: '/events', changefreq: 'daily', priority: '0.8', lastmod: today, image: null },
    { path: '/milestones', changefreq: 'weekly', priority: '0.7', lastmod: today, image: null },
    { path: '/changelog', changefreq: 'weekly', priority: '0.7', lastmod: today, image: null },
    { path: '/feed', changefreq: 'daily', priority: '0.8', lastmod: today, image: null },
    { path: '/jobs', changefreq: 'daily', priority: '0.8', lastmod: today, image: null },
    { path: '/tree', changefreq: 'weekly', priority: '0.8', lastmod: today, image: null },
  ];

  let memberRows: { username: string; updated_at: string }[] = [];
  let eventRows: { slug: string; created_at: string }[] = [];
  let landingRows: { slug: string; updated_at: string }[] = [];
  if (db) {
    try {
      const [membersRes, eventsRes, projectPages] = await Promise.all([
        db
          .prepare('SELECT username, updated_at FROM members ORDER BY id ASC')
          .all<{ username: string; updated_at: string }>(),
        db
          .prepare('SELECT slug, created_at FROM events WHERE COALESCE(is_demo, 0) = 0 ORDER BY id DESC')
          .all<{ slug: string; created_at: string }>(),
        getPublishedProjectPageSlugs(db),
      ]);
      memberRows = membersRes.results ?? [];
      eventRows = eventsRes.results ?? [];
      landingRows = projectPages;
    } catch {
      memberRows = [];
      eventRows = [];
      landingRows = [];
    }
  }

  const staticXml = staticRoutes
    .map((route) => {
      const loc = escapeXml(`${SITE_ORIGIN}${route.path}`);
      const imageXml = route.image
        ? `\n    <image:image>\n      <image:loc>${escapeXml(route.image)}</image:loc>\n      <image:title>${escapeXml('KarawangDev — Komunitas Developer Karawang')}</image:title>\n    </image:image>`
        : '';
      return `  <url>
    <loc>${loc}</loc>
    <lastmod>${route.lastmod}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>${imageXml}
  </url>`;
    })
    .join('\n');

  const memberXml = memberRows
    .map((m) => {
      const loc = escapeXml(`${SITE_ORIGIN}/u/${encodeURIComponent(m.username)}`);
      return `  <url>
    <loc>${loc}</loc>
    <lastmod>${toIsoDate(m.updated_at)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>`;
    })
    .join('\n');

  const eventXml = eventRows
    .map((ev) => {
      const loc = escapeXml(`${SITE_ORIGIN}/events/${encodeURIComponent(ev.slug)}`);
      return `  <url>
    <loc>${loc}</loc>
    <lastmod>${toIsoDate(ev.created_at)}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`;
    })
    .join('\n');

  const landingXml = landingRows
    .map((lp) => {
      const loc = escapeXml(`${SITE_ORIGIN}/p/${encodeURIComponent(lp.slug)}`);
      return `  <url>
    <loc>${loc}</loc>
    <lastmod>${toIsoDate(lp.updated_at)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${staticXml}
${eventXml}
${landingXml}
${memberXml}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=1800',
    },
  });
};
