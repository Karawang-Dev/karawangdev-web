import type { APIRoute } from 'astro';
import { jsonResponse, requireCronOrAdmin } from '../../../lib/admin';
import { getAdminDashboardData } from '../../../lib/db';
import { sendWebReleaseAnnouncementToDiscord } from '../../../lib/discord';

interface AnnouncementPayload {
  id?: unknown;
}

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const auth = await requireCronOrAdmin(request, cookies, locals.runtime?.env);
  if (!auth.ok) return auth.response;

  let releaseId: number | undefined;
  try {
    const raw = await request.text();
    if (raw.trim()) {
      const parsed = JSON.parse(raw) as AnnouncementPayload;
      if (parsed.id !== undefined && parsed.id !== null && String(parsed.id).trim() !== '') {
        const candidate = Number(parsed.id);
        if (!Number.isInteger(candidate) || candidate <= 0) {
          return jsonResponse({ error: 'ID release tidak valid.' }, 400);
        }
        releaseId = candidate;
      }
    }
  } catch {
    return jsonResponse({ error: 'Format payload tidak valid.' }, 400);
  }

  const result = await sendWebReleaseAnnouncementToDiscord(auth.env, auth.db, { releaseId });
  if (!result.ok) {
    return jsonResponse(
      { error: result.error || 'Gagal mengirim pengumuman update web ke Discord.' },
      502
    );
  }

  const data = auth.viaCron ? undefined : await getAdminDashboardData(auth.db);

  return jsonResponse({
    ok: true,
    skipped: Boolean(result.skipped),
    count: result.count,
    versions: result.versions,
    ...(data ? { data } : {}),
  });
};
