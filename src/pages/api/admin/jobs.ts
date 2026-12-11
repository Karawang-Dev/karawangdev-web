import type { APIRoute } from 'astro';
import { jsonResponse, requireAdminApi } from '../../../lib/admin';
import {
  deleteCommunityJob,
  getAdminDashboardData,
  getCommunityJobById,
  updateCommunityJobStatus,
} from '../../../lib/db';
import { notifyDiscordJobApproved, scheduleDiscordTask } from '../../../lib/discord';

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const guard = await requireAdminApi(cookies, locals.runtime?.env);
  if (!guard.ok) return guard.response;

  let body: { action?: unknown; id?: unknown };
  try {
    body = (await request.json()) as { action?: unknown; id?: unknown };
  } catch {
    return jsonResponse({ error: 'Format payload tidak valid.' }, 400);
  }

  const jobId = Number(body.id);
  const action = String(body.action ?? '').trim().toLowerCase();
  if (!Number.isInteger(jobId) || jobId <= 0) {
    return jsonResponse({ error: 'ID lowongan tidak valid.' }, 400);
  }

  const existing = await getCommunityJobById(guard.db, jobId);
  if (!existing) {
    return jsonResponse({ error: 'Lowongan tidak ditemukan.' }, 404);
  }

  try {
    if (action === 'delete') {
      await deleteCommunityJob(guard.db, jobId);
    } else if (action === 'approve') {
      await updateCommunityJobStatus(guard.db, jobId, 'approved');
      if (existing.status !== 'approved' && locals.runtime?.env) {
        scheduleDiscordTask(
          locals,
          notifyDiscordJobApproved(locals.runtime.env, {
            title: existing.title,
            companyName: existing.company_name,
            jobType: existing.job_type,
            workMode: existing.work_mode,
            location: existing.location,
            salaryRange: existing.salary_range,
            applyUrl: existing.apply_url,
          })
        );
      }
    } else if (action === 'reject') {
      await updateCommunityJobStatus(guard.db, jobId, 'rejected');
    } else if (action === 'close') {
      await updateCommunityJobStatus(guard.db, jobId, 'closed');
    } else {
      return jsonResponse({ error: 'Aksi tidak valid.' }, 400);
    }

    const data = await getAdminDashboardData(guard.db);
    return jsonResponse({ ok: true, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return jsonResponse({ error: `Gagal memproses lowongan: ${msg}` }, 500);
  }
};
