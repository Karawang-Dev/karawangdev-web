import type { APIRoute } from 'astro';
import { getBuilderLeaderboard, getMemberByUsername, getRankedMemberProjects } from '../../../../lib/db';
import {
  formatMemberCode,
  getDeveloperArchetype,
  getKarawangCodingShift,
  getMemberTier,
  parseSkills,
} from '../../../../lib/member';
import { renderMemberOgPng } from '../../../../lib/ogPng';

export const GET: APIRoute = async ({ params, locals }) => {
  const db = locals.runtime?.env?.DB;
  const username = (params.username ?? '').trim();
  if (!db || !username) {
    return new Response('Not found', { status: 404 });
  }

  const member = await getMemberByUsername(db, username);
  if (!member) {
    return new Response('Member not found', { status: 404 });
  }

  const [allRankedProjects, leaderboard] = await Promise.all([
    getRankedMemberProjects(db, ''),
    getBuilderLeaderboard(db),
  ]);

  const memberProjects = allRankedProjects.filter(
    (p) => p.author_username?.toLowerCase() === member.username.toLowerCase()
  );
  const totalUpvotes = memberProjects.reduce((sum, p) => sum + p.upvotes, 0);
  const builderEntry =
    leaderboard.find((b) => b.username.toLowerCase() === member.username.toLowerCase()) ?? null;

  const tier = getMemberTier(member.id);
  const skills = parseSkills(member.skills);
  const archetype = getDeveloperArchetype({
    topics: memberProjects.map((p) => p.topic),
    techStacks: memberProjects.map((p) => p.tech_stack),
    skills,
    role: member.role,
  });
  const vibe = member.vibe?.trim() || getKarawangCodingShift().code;

  const png = await renderMemberOgPng({
    memberCode: formatMemberCode(member.id),
    tierLabel: tier.label,
    isGenesis: tier.key === 'genesis',
    displayName: member.name || member.username,
    username: member.username,
    roleZone: `${member.role || 'Developer'} - ${member.zone || 'Karawang, ID'}`,
    archetypeTitle: archetype.title,
    vibe,
    projectCount: memberProjects.length,
    totalUpvotes,
    builderRank: builderEntry?.builder_rank ?? null,
    builderScore: builderEntry?.score ?? null,
  });

  return new Response(png as unknown as BodyInit, {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
    },
  });
};
