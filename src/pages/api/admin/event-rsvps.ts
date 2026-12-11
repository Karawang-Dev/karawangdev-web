import type { APIRoute } from 'astro';
import { jsonResponse, requireAdminApi } from '../../../lib/admin';
import {
  getAdminDashboardData,
  getAdminEventCheckinCode,
  getAdminEventRsvps,
  updateAdminEventRsvp,
} from '../../../lib/db';

interface RsvpAdminPayload {
  action?: unknown;
  rsvp_id?: unknown;
  attended?: unknown;
  status?: unknown;
}

export const GET: APIRoute = async ({ url, cookies, locals }) => {
  const guard = await requireAdminApi(cookies, locals.runtime?.env);
  if (!guard.ok) return guard.response;

  const eventId = Number(url.searchParams.get('event_id'));
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return jsonResponse({ error: 'Parameter event_id tidak valid.' }, 400);
  }

  const [rsvps, checkinCode] = await Promise.all([
    getAdminEventRsvps(guard.db, eventId),
    getAdminEventCheckinCode(guard.db, eventId),
  ]);
  return jsonResponse({ ok: true, rsvps, checkinCode });
};

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const guard = await requireAdminApi(cookies, locals.runtime?.env);
  if (!guard.ok) return guard.response;

  let body: RsvpAdminPayload;
  try {
    body = (await request.json()) as RsvpAdminPayload;
  } catch {
    return jsonResponse({ error: 'Format payload tidak valid.' }, 400);
  }

  const rsvpId = Number(body.rsvp_id);
  if (!Number.isInteger(rsvpId) || rsvpId <= 0) {
    return jsonResponse({ error: 'ID RSVP tidak valid.' }, 400);
  }

  const action = String(body.action ?? '').trim().toLowerCase();

  try {
    let eventId: number | null = null;
    if (action === 'checkin') {
      const attended = body.attended === true || body.attended === 1 ? 1 : 0;
      eventId = await updateAdminEventRsvp(guard.db, rsvpId, { attended });
    } else if (action === 'set_status') {
      const rawStatus = String(body.status ?? '').trim().toLowerCase();
      if (rawStatus !== 'confirmed' && rawStatus !== 'waitlist' && rawStatus !== 'cancelled') {
        return jsonResponse({ error: 'Status RSVP harus confirmed, waitlist, atau cancelled.' }, 400);
      }
      eventId = await updateAdminEventRsvp(guard.db, rsvpId, { status: rawStatus });
    } else {
      return jsonResponse({ error: 'Aksi tidak dikenali.' }, 400);
    }

    if (!eventId) {
      return jsonResponse({ error: 'Data RSVP tidak ditemukan.' }, 404);
    }

    const [rsvps, data] = await Promise.all([
      getAdminEventRsvps(guard.db, eventId),
      getAdminDashboardData(guard.db),
    ]);
    return jsonResponse({ ok: true, rsvps, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return jsonResponse({ error: `Gagal memperbarui RSVP: ${msg}` }, 500);
  }
};
