import type { APIRoute } from 'astro';
import { getProjectPageBySlug } from '../../../../lib/db';
import { renderProjectOgPng } from '../../../../lib/ogPng';
import { getShowcaseTopicMeta } from '../../../../lib/showcase';

export const GET: APIRoute = async ({ params, locals }) => {
  const db = locals.runtime?.env?.DB;
  const slug = (params.slug ?? '').trim().toLowerCase();
  if (!db || !slug) {
    return new Response('Not found', { status: 404 });
  }

  const view = await getProjectPageBySlug(db, slug, '');
  if (!view) {
    return new Response('Project landing page not found', { status: 404 });
  }

  const { page, project } = view;
  const topicMeta = getShowcaseTopicMeta(project.topic);
  const png = await renderProjectOgPng({
    name: project.name,
    slug: page.slug,
    tagline: page.tagline?.trim() || project.description,
    authorUsername: project.author_username,
    topicLabel: topicMeta.label,
    accentId: page.accent,
    version: page.latest_version,
    rank: project.rank,
    upvotes: project.upvotes,
    techStack: project.tech_stack ?? '',
  });

  return new Response(png as unknown as BodyInit, {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
    },
  });
};
