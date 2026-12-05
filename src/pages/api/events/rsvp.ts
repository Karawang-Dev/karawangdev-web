import type { APIRoute } from 'astro';
import { getSessionUser } from '../../../lib/auth';
import { cancelEventRsvp, reserveEventSeat } from '../../../lib/db';
import { notifyDiscordEventRsvp, scheduleDiscordTask } from '../../../lib/discord';

interface RsvpPayload {
  event_id?: unknown;
  action?: unknown;
  note?: unknown;
}

function json(payload: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const env = locals.runtime?.env;
  if (!env?.DB || !env?.SESSION_SECRET) {
    return json({ error: 'Layanan database atau autentikasi belum dikonfigurasi.' }, 500);
  }

  const user = await getSessionUser(cookies, env.SESSION_SECRET);
  if (!user) {
    return json({ error: 'Silakan login dengan akun GitHub terlebih dahulu untuk reserve kursi.' }, 401);
  }

  let body: RsvpPayload;
  try {
    body = (await request.json()) as RsvpPayload;
  } catch {
    return json({ error: 'Format payload tidak valid.' }, 400);
  }

  const eventId = Number(body.event_id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return json({ error: 'ID event tidak valid.' }, 400);
  }

  const action = String(body.action ?? 'reserve').trim().toLowerCase();
  const noteRaw = typeof body.note === 'string' ? body.note.trim().slice(0, 160) : '';
  const note = noteRaw.length > 0 ? noteRaw : null;

  try {
    if (action === 'cancel') {
      const result = await cancelEventRsvp(env.DB, eventId, user.id);
      if (!result.ok) {
        return json({ error: result.error || 'Gagal membatalkan reservasi.' }, result.statusCode ?? 400);
      }
      if (result.event) {
        scheduleDiscordTask(
          locals,
          notifyDiscordEventRsvp(env, {
            action: 'cancel',
            username: user.username,
            eventTitle: result.event.title,
            eventSlug: result.event.slug,
            confirmedCount: result.event.confirmed_count,
            quota: result.event.quota,
            waitlistCount: result.event.waitlist_count,
          })
        );
      }
      return json({ ok: true, action: 'cancel', event: result.event });
    }

    const result = await reserveEventSeat(env.DB, eventId, user.id, note);
    if (!result.ok) {
      return json({ error: result.error || 'Gagal memproses reservasi.' }, result.statusCode ?? 400);
    }

    if (result.event) {
      scheduleDiscordTask(
        locals,
        notifyDiscordEventRsvp(env, {
          action: 'reserve',
          assignedStatus: result.assignedStatus,
          username: user.username,
          ticketCode: result.event.my_rsvp?.ticket_code,
          note,
          eventTitle: result.event.title,
          eventSlug: result.event.slug,
          confirmedCount: result.event.confirmed_count,
          quota: result.event.quota,
          waitlistCount: result.event.waitlist_count,
        })
      );
    }

    return json({
      ok: true,
      action: 'reserve',
      assignedStatus: result.assignedStatus,
      event: result.event,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database error';
    return json({ error: `Gagal memproses RSVP: ${message}` }, 500);
  }
};
