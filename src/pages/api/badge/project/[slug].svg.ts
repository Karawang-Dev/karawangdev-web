import type { APIRoute } from 'astro';
import { handleProjectBadgeRequest } from '../../../../lib/badges';

export const GET: APIRoute = async ({ params, locals, url }) => {
  return handleProjectBadgeRequest(locals.runtime?.env?.DB, params.slug, url);
};
