import type { APIRoute } from 'astro';
import { jsonResponse, requireAdminApi } from '../../../lib/admin';
import { getAdminDashboardData, setMemberAdminRole } from '../../../lib/db';

interface MemberAdminPayload {
  id?: unknown;
  is_admin?: unknown;
}

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const guard = await requireAdminApi(cookies, locals.runtime?.env);
  if (!guard.ok) return guard.response;

  let body: MemberAdminPayload;
  try {
    body = (await request.json()) as MemberAdminPayload;
  } catch {
    return jsonResponse({ error: 'Format payload tidak valid.' }, 400);
  }

  const targetId = Number(body.id);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return jsonResponse({ error: 'ID member tidak valid.' }, 400);
  }

  const nextAdmin = body.is_admin === true || body.is_admin === 1;
  if (targetId === guard.user.id && !nextAdmin) {
    return jsonResponse(
      { error: 'Tidak bisa mencabut akses admin dari akun yang sedang login.' },
      400
    );
  }

  try {
    await setMemberAdminRole(guard.db, targetId, nextAdmin);
    const data = await getAdminDashboardData(guard.db);
    return jsonResponse({ ok: true, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return jsonResponse({ error: `Gagal mengubah role member: ${msg}` }, 500);
  }
};
