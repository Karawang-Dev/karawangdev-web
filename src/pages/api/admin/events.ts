import type { APIRoute } from 'astro';
import {
  cleanHttpUrl,
  cleanOptionalText,
  cleanRequiredText,
  jsonResponse,
  requireAdminApi,
} from '../../../lib/admin';
import {
  deleteAdminEvent,
  getAdminDashboardData,
  saveAdminEvent,
} from '../../../lib/db';
import { notifyDiscordEventPublished, scheduleDiscordTask } from '../../../lib/discord';
import { checkAndSyncMilestones } from '../../../lib/milestones';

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
  event_format?: unknown;
  venue_address?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  maps_url?: unknown;
  quota?: unknown;
  duration_minutes?: unknown;
  speaker_name?: unknown;
  rsvp_enabled?: unknown;
}

function parseCoordinate(raw: unknown, min: number, max: number): number | null {
  if (raw === null || raw === undefined || String(raw).trim() === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < min || num > max) return Number.NaN;
  return Number(num.toFixed(6));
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

    const mapsRaw = cleanRequiredText(body.maps_url, 320);
    if (mapsRaw && !cleanHttpUrl(mapsRaw, 320)) {
      return jsonResponse({ error: 'Link Google Maps harus diawali http:// atau https://' }, 400);
    }

    const latitude = parseCoordinate(body.latitude, -90, 90);
    const longitude = parseCoordinate(body.longitude, -180, 180);
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      return jsonResponse({ error: 'Koordinat latitude/longitude tidak valid.' }, 400);
    }

    const quotaRaw = body.quota === null || body.quota === undefined || String(body.quota).trim() === ''
      ? null
      : Number(body.quota);
    if (quotaRaw !== null && (!Number.isInteger(quotaRaw) || quotaRaw < 1 || quotaRaw > 10000)) {
      return jsonResponse({ error: 'Kuota kursi harus bilangan bulat antara 1 sampai 10.000.' }, 400);
    }

    const durationRaw = body.duration_minutes ? Number(body.duration_minutes) : 120;
    const durationMinutes =
      Number.isInteger(durationRaw) && durationRaw >= 15 && durationRaw <= 1440 ? durationRaw : 120;

    const rawFormat = String(body.event_format ?? 'offline').trim().toLowerCase();
    const eventFormat: 'offline' | 'online' | 'hybrid' =
      rawFormat === 'online' || rawFormat === 'hybrid' ? rawFormat : 'offline';

    const status = String(body.status ?? 'upcoming').trim().toLowerCase() === 'past' ? 'past' : 'upcoming';
    const isDemo = body.is_demo === true || body.is_demo === 1 ? 1 : 0;
    const rsvpEnabled = body.rsvp_enabled === false || body.rsvp_enabled === 0 ? 0 : 1;
    const rawPartner = body.partner_id !== null && body.partner_id !== '' ? Number(body.partner_id) : null;
    const partnerId = rawPartner && Number.isInteger(rawPartner) && rawPartner > 0 ? rawPartner : null;

    const saved = await saveAdminEvent(guard.db, {
      id: id && Number.isInteger(id) && id > 0 ? id : undefined,
      title,
      description,
      eventDate,
      location,
      registrationUrl: cleanHttpUrl(regRaw),
      status,
      isDemo,
      partnerId,
      eventFormat,
      venueAddress: cleanOptionalText(body.venue_address, 240),
      latitude,
      longitude,
      mapsUrl: cleanHttpUrl(mapsRaw, 320),
      quota: quotaRaw,
      durationMinutes,
      speakerName: cleanOptionalText(body.speaker_name, 120),
      rsvpEnabled,
    });

    const data = await getAdminDashboardData(guard.db);
    if (saved.isNew && isDemo === 0 && locals.runtime?.env) {
      if (status === 'upcoming') {
        const partnerName = partnerId
          ? data.partners.find((p) => p.id === partnerId)?.name ?? null
          : null;
        scheduleDiscordTask(
          locals,
          notifyDiscordEventPublished(locals.runtime.env, {
            title,
            slug: saved.slug,
            description,
            eventDate,
            location,
            venueAddress: cleanOptionalText(body.venue_address, 240),
            eventFormat,
            quota: quotaRaw,
            speakerName: cleanOptionalText(body.speaker_name, 120),
            partnerName,
          })
        );
      }
      scheduleDiscordTask(locals, checkAndSyncMilestones(guard.db, locals.runtime.env));
    }
    return jsonResponse({ ok: true, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return jsonResponse({ error: `Gagal menyimpan event: ${msg}` }, 500);
  }
};
