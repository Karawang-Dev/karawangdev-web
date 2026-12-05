import type { APIRoute } from 'astro';
import { jsonResponse, requireAdminApi } from '../../../lib/admin';
import { sendWeeklyDigestToDiscord } from '../../../lib/discord';

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const env = locals.runtime?.env;
  if (!env?.DB) {
    return jsonResponse({ error: 'Database belum dikonfigurasi.' }, 500);
  }

  const cronSecret = env.CRON_SECRET?.trim();
  const authHeader = request.headers.get('authorization') ?? '';
  const isCronAuthorized = Boolean(
    cronSecret && cronSecret.length >= 16 && authHeader === `Bearer ${cronSecret}`
  );

  if (!isCronAuthorized) {
    const guard = await requireAdminApi(cookies, env);
    if (!guard.ok) return guard.response;
  }

  const result = await sendWeeklyDigestToDiscord(env, env.DB);
  if (!result.ok) {
    return jsonResponse({ error: result.error || 'Gagal mengirim Weekly Digest ke Discord.' }, 502);
  }

  return jsonResponse({ ok: true, summary: result.summary });
};
