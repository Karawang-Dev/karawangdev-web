import type { APIRoute } from 'astro';
import { jsonResponse, requireAdminApi } from '../../../lib/admin';
import {
  deleteAdminProject,
  getAdminDashboardData,
  updateAdminProject,
} from '../../../lib/db';
import { isValidShowcaseTopic, normalizeShowcaseTopic, type ShowcaseTopicId } from '../../../lib/showcase';

interface ProjectAdminPayload {
  action?: unknown;
  id?: unknown;
  is_active?: unknown;
  category?: unknown;
  topic?: unknown;
}

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const guard = await requireAdminApi(cookies, locals.runtime?.env);
  if (!guard.ok) return guard.response;

  let body: ProjectAdminPayload;
  try {
    body = (await request.json()) as ProjectAdminPayload;
  } catch {
    return jsonResponse({ error: 'Format payload tidak valid.' }, 400);
  }

  const id = Number(body.id);
  const action = String(body.action ?? 'update').trim().toLowerCase();

  if (!Number.isInteger(id) || id <= 0) {
    return jsonResponse({ error: 'ID project tidak valid.' }, 400);
  }

  try {
    if (action === 'delete') {
      await deleteAdminProject(guard.db, id);
    } else {
      const patch: { is_active?: number; category?: 'official' | 'member'; topic?: ShowcaseTopicId } = {};
      if (typeof body.is_active === 'boolean' || typeof body.is_active === 'number') {
        patch.is_active = body.is_active ? 1 : 0;
      }
      if (body.category === 'official' || body.category === 'member') {
        patch.category = body.category;
      }
      if (isValidShowcaseTopic(body.topic)) {
        patch.topic = normalizeShowcaseTopic(body.topic);
      }
      await updateAdminProject(guard.db, id, patch);
    }

    const data = await getAdminDashboardData(guard.db);
    return jsonResponse({ ok: true, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return jsonResponse({ error: `Gagal memproses project: ${msg}` }, 500);
  }
};
