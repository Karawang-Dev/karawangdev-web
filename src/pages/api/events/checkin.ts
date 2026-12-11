import type { APIRoute } from 'astro';
import { getSessionUser } from '../../../lib/auth';
import { checkInMemberToEvent, getEvents } from '../../../lib/db';

function json(payload: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const env = locals.runtime?.env;
  if (!env?.DB || !env?.SESSION_SECRET) {
    return json({ error: 'Layanan database atau autentikasi belum dikonfigurasi.' }, 500);
  }

  const user = await getSessionUser(cookies, env.SESSION_SECRET);
  if (!user) {
    return json({ error: 'Silakan login dengan akun GitHub untuk check-in kehadiran.' }, 401);
  }

  let body: { code?: unknown };
  try {
    body = (await request.json()) as { code?: unknown };
  } catch {
    return json({ error: 'Format payload tidak valid.' }, 400);
  }

  const code = typeof body.code === 'string' ? body.code.trim() : '';
  const result = await checkInMemberToEvent(env.DB, user.id, code);
  if (!result.ok) {
    return json({ error: result.error || 'Gagal check-in meetup.' }, 400);
  }

  const events = await getEvents(env.DB, user.id);
  const updatedEvent = events.find((e) => e.id === result.eventId) ?? null;

  return json({
    ok: true,
    eventId: result.eventId,
    eventTitle: result.eventTitle,
    eventSlug: result.eventSlug,
    ticketCode: result.ticketCode,
    alreadyCheckedIn: result.alreadyCheckedIn,
    event: updatedEvent,
  });
};
