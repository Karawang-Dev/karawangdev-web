import type { APIRoute } from 'astro';
import {
  cleanHttpUrl,
  cleanRequiredText,
  jsonResponse,
  requireAdminApi,
} from '../../../lib/admin';
import {
  deleteAdminEvent,
  getAdminDashboardData,
  saveAdminEvent,
} from '../../../lib/db';

interface EventPayload {
  action?: unknown;
  id?: unknown;
  title?: unknown;
  description?: unknown;
  event_date?: unknown;
  location?: unknown;
  registration_url?: unknown;
  status?: unknown;
  is_demo?: unknown;
  partner_id?: unknown;
}

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const guard = await requireAdminApi(cookies, locals.runtime?.env);
  if (!guard.ok) return guard.response;

  let body: EventPayload;
  try {
    body = (await request.json()) as EventPayload;
  } catch {
    return jsonResponse({ error: 'Format payload tidak valid.' }, 400);
  }

  const action = String(body.action ?? 'save').trim().toLowerCase();
  const id = body.id !== undefined && body.id !== null ? Number(body.id) : undefined;

  try {
    if (action === 'delete') {
      if (!id || !Number.isInteger(id) || id <= 0) {
        return jsonResponse({ error: 'ID event tidak valid.' }, 400);
      }
      await deleteAdminEvent(guard.db, id);
      const data = await getAdminDashboardData(guard.db);
      return jsonResponse({ ok: true, data });
    }

    const title = cleanRequiredText(body.title, 120);
    const description = cleanRequiredText(body.description, 600);
    const eventDate = cleanRequiredText(body.event_date, 40);
    const location = cleanRequiredText(body.location, 140);

    if (!title || !description || !eventDate || !location) {
      return jsonResponse(
        { error: 'Judul, deskripsi, tanggal event, dan lokasi wajib diisi.' },
        400
      );
    }

    const regRaw = cleanRequiredText(body.registration_url, 240);
    if (regRaw && !cleanHttpUrl(regRaw)) {
      return jsonResponse({ error: 'URL pendaftaran harus diawali http:// atau https://' }, 400);
    }

    const status = String(body.status ?? 'upcoming').trim().toLowerCase() === 'past' ? 'past' : 'upcoming';
    const isDemo = body.is_demo === true || body.is_demo === 1 ? 1 : 0;
    const rawPartner = body.partner_id !== null && body.partner_id !== '' ? Number(body.partner_id) : null;
    const partnerId = rawPartner && Number.isInteger(rawPartner) && rawPartner > 0 ? rawPartner : null;

    await saveAdminEvent(guard.db, {
      id: id && Number.isInteger(id) && id > 0 ? id : undefined,
      title,
      description,
      eventDate,
      location,
      registrationUrl: cleanHttpUrl(regRaw),
      status,
      isDemo,
      partnerId,
    });

    const data = await getAdminDashboardData(guard.db);
    return jsonResponse({ ok: true, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return jsonResponse({ error: `Gagal menyimpan event: ${msg}` }, 500);
  }
};
