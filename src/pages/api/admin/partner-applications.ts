import type { APIRoute } from 'astro';
import { jsonResponse, requireAdminApi } from '../../../lib/admin';
import { getAdminDashboardData, reviewPartnerApplication } from '../../../lib/db';

interface ReviewPayload {
  id?: unknown;
  action?: unknown;
}

const VALID_ACTIONS = new Set(['approve', 'reject', 'delete']);

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const guard = await requireAdminApi(cookies, locals.runtime?.env);
  if (!guard.ok) return guard.response;

  let body: ReviewPayload;
  try {
    body = (await request.json()) as ReviewPayload;
  } catch {
    return jsonResponse({ error: 'Format payload tidak valid.' }, 400);
  }

  const id = Number(body.id);
  const action = String(body.action ?? '').trim().toLowerCase();

  if (!Number.isInteger(id) || id <= 0 || !VALID_ACTIONS.has(action)) {
    return jsonResponse({ error: 'ID atau aksi review tidak valid.' }, 400);
  }

  try {
    const found = await reviewPartnerApplication(
      guard.db,
      id,
      action as 'approve' | 'reject' | 'delete'
    );
    if (!found) {
      return jsonResponse({ error: 'Pengajuan partner tidak ditemukan.' }, 404);
    }
    const data = await getAdminDashboardData(guard.db);
    return jsonResponse({ ok: true, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return jsonResponse({ error: `Gagal memproses pengajuan: ${msg}` }, 500);
  }
};
