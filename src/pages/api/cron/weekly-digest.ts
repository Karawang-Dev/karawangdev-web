import type { APIRoute } from 'astro';
import { jsonResponse, requireCronOrAdmin } from '../../../lib/admin';
import { sendWeeklyDigestToDiscord } from '../../../lib/discord';

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const auth = await requireCronOrAdmin(request, cookies, locals.runtime?.env);
  if (!auth.ok) return auth.response;

  const result = await sendWeeklyDigestToDiscord(auth.env, auth.db);
  if (!result.ok) {
    return jsonResponse({ error: result.error || 'Gagal mengirim Weekly Digest ke Discord.' }, 502);
  }

  return jsonResponse({ ok: true, summary: result.summary });
};
