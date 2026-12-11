import type { APIRoute } from 'astro';
import {
  getActivePartners,
  getActiveProjects,
  getBuilderLeaderboard,
  getCommunityPulse,
  getEvents,
  getMemberCount,
  getPublicJobs,
  getPublishedWebReleases,
  getRankedMemberProjects,
  getRecentDevlogs,
} from '../../../lib/db';
import { formatMemberCode } from '../../../lib/member';
import { getShowcaseTopicMeta } from '../../../lib/showcase';
import { SITE_EMAIL, SITE_ORIGIN } from '../../../lib/site';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export const OPTIONS: APIRoute = async () => {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
};

export const GET: APIRoute = async ({ locals }) => {
  const db = locals.runtime?.env?.DB;

  const [memberCount, officialProjects, rankedProjects, leaderboard, partners, events, pulse, releases, jobs, devlogs] = db
    ? await Promise.all([
        getMemberCount(db),
        getActiveProjects(db, 'official'),
        getRankedMemberProjects(db, ''),
        getBuilderLeaderboard(db),
        getActivePartners(db),
        getEvents(db),
        getCommunityPulse(db),
        getPublishedWebReleases(db, 10),
        getPublicJobs(db),
        getRecentDevlogs(db, { limit: 10 }),
      ])
    : [0, [], [], [], [], [], null, [], [], []];

  const realUpcomingEvents = events.filter(
    (ev) => ev.status === 'upcoming' && Number(ev.is_demo) === 0
  );

  const payload = {
    schemaVersion: '1.0',
    generatedAt: new Date().toISOString(),
    organization: {
      name: 'KarawangDev',
      tagline: 'Komunitas IT & Developer Open-Source Karawang',
      url: SITE_ORIGIN,
      email: SITE_EMAIL,
      region: 'Karawang, Jawa Barat, Indonesia',
      socials: {
        github: 'https://github.com/karawangdev',
        repository: 'https://github.com/karawangdev/karawangdev-web',
        instagram: 'https://instagram.com/karawangdev',
        linkedin: 'https://www.linkedin.com/company/karawangdev',
      },
    },
    discovery: {
      llmsTxt: `${SITE_ORIGIN}/llms.txt`,
      llmsFullTxt: `${SITE_ORIGIN}/llms-full.txt`,
      openApi: `${SITE_ORIGIN}/openapi.json`,
      agentCard: `${SITE_ORIGIN}/.well-known/agent-card.json`,
      apiCatalog: `${SITE_ORIGIN}/.well-known/api-catalog`,
      sitemap: `${SITE_ORIGIN}/sitemap.xml`,
    },
    stats: {
      members: memberCount,
      officialProjects: officialProjects.length,
      memberProjects: rankedProjects.length,
      partners: partners.length,
      realUpcomingEvents: realUpcomingEvents.length,
      activeJobs: jobs.length,
    },
    pulse,
    officialProjects: officialProjects.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      repoUrl: p.repo_url,
      liveUrl: p.live_url,
      techStack: p.tech_stack,
      topic: p.topic,
      topicLabel: getShowcaseTopicMeta(p.topic).label,
      landingUrl: p.landing_slug ? `${SITE_ORIGIN}/p/${encodeURIComponent(p.landing_slug)}` : null,
      badgeUrl: `${SITE_ORIGIN}/api/badge/project/${encodeURIComponent(p.slug)}.svg`,
    })),
    showcaseProjects: rankedProjects.map((p) => ({
      id: p.id,
      slug: p.slug,
      rank: p.rank,
      name: p.name,
      description: p.description,
      repoUrl: p.repo_url,
      liveUrl: p.live_url,
      techStack: p.tech_stack,
      topic: p.topic,
      topicLabel: getShowcaseTopicMeta(p.topic).label,
      landingUrl: p.landing_slug ? `${SITE_ORIGIN}/p/${encodeURIComponent(p.landing_slug)}` : null,
      authorUsername: p.author_username,
      upvotes: p.upvotes,
      badgeUrl: `${SITE_ORIGIN}/api/badge/project/${encodeURIComponent(p.slug)}.svg`,
    })),
    leaderboard: leaderboard.slice(0, 30).map((m) => ({
      rank: m.builder_rank,
      memberCode: formatMemberCode(m.id),
      username: m.username,
      name: m.name,
      role: m.role,
      zone: m.zone,
      affiliation: m.affiliation,
      referralCount: m.referral_count,
      referralPoints: m.referral_points,
      availability: m.availability,
      score: m.score,
      projectCount: m.project_count,
      upvotesReceived: m.upvotes_received,
      profileUrl: `${SITE_ORIGIN}/u/${encodeURIComponent(m.username)}`,
    })),
    partners: partners.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      description: p.description,
      websiteUrl: p.website_url,
    })),
    events: events.map((ev) => ({
      id: ev.id,
      slug: ev.slug,
      title: ev.title,
      description: ev.description,
      status: ev.status,
      isDemo: Number(ev.is_demo) === 1,
      eventDate: ev.event_date,
      format: ev.event_format,
      location: ev.location,
      venueAddress: ev.venue_address,
      speakerName: ev.speaker_name,
      quota: ev.quota,
      confirmedCount: ev.confirmed_count,
      waitlistCount: ev.waitlist_count,
      rsvpEnabled: Number(ev.rsvp_enabled) === 1,
      partnerName: ev.partner_name,
      url: `${SITE_ORIGIN}/events/${encodeURIComponent(ev.slug)}`,
    })),
    changelog: releases.map((rel) => ({
      id: rel.id,
      version: rel.version,
      title: rel.title,
      summary: rel.summary,
      category: rel.category,
      sourceCommit: rel.source_commit,
      publishedAt: rel.published_at,
      url: `${SITE_ORIGIN}/changelog#release-${encodeURIComponent(rel.version.toLowerCase().replace(/[^a-z0-9.-]+/g, '-'))}`,
    })),
    jobs: jobs.map((job) => ({
      id: job.id,
      title: job.title,
      companyName: job.company_name,
      jobType: job.job_type,
      workMode: job.work_mode,
      location: job.location,
      salaryRange: job.salary_range,
      techStack: job.tech_stack,
      applyUrl: job.apply_url,
      url: `${SITE_ORIGIN}/jobs`,
    })),
    recentDevlogs: devlogs.map((d) => ({
      id: d.id,
      username: d.username,
      mood: d.mood,
      location: d.location,
      content: d.content,
      projectName: d.project_name,
      createdAt: d.created_at,
    })),
  };

  return new Response(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      ...CORS_HEADERS,
    },
  });
};
