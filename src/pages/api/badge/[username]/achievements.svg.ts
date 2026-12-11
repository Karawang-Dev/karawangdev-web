import type { APIRoute } from 'astro';
import { handleBadgeRequest } from '../../../../lib/badges';

export const GET: APIRoute = async ({ params, locals, url }) => {
  return handleBadgeRequest(locals.runtime?.env?.DB, params.username, url, 'achievements');
};
