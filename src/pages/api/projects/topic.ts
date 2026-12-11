import type { APIRoute } from 'astro';
import { getSessionUser } from '../../../lib/auth';
import { updateMemberProjectSettings } from '../../../lib/db';
import { cleanPortfolioUrl } from '../../../lib/member';
import { isValidShowcaseTopic, normalizeShowcaseTopic } from '../../../lib/showcase';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

export const POST: APIRoute = async ({ request, locals, cookies }) => {
  const env = locals.runtime?.env;
  if (!env?.DB || !env?.SESSION_SECRET) {
    return new Response(JSON.stringify({ error: 'Server belum dikonfigurasi.' }), {
      status: 500,
      headers: JSON_HEADERS,
    });
  }

  const user = await getSessionUser(cookies, env.SESSION_SECRET);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Silakan login terlebih dahulu.' }), {
      status: 401,
      headers: JSON_HEADERS,
    });
  }

  let body: {
    projectId?: unknown;
    topic?: unknown;
    liveUrl?: unknown;
    collabOpen?: unknown;
    collabRoles?: unknown;
    collabNote?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return new Response(JSON.stringify({ error: 'Payload tidak valid.' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const projectId = Number(body.projectId);
  if (!Number.isInteger(projectId) || projectId <= 0) {
    return new Response(JSON.stringify({ error: 'ID project tidak valid.' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const patch: {
    topic?: ReturnType<typeof normalizeShowcaseTopic>;
    liveUrl?: string | null;
    collabOpen?: boolean;
    collabRoles?: string | null;
    collabNote?: string | null;
  } = {};

  if (body.topic !== undefined) {
    if (!isValidShowcaseTopic(body.topic)) {
      return new Response(JSON.stringify({ error: 'Kategori tidak valid.' }), {
        status: 400,
        headers: JSON_HEADERS,
      });
    }
    patch.topic = normalizeShowcaseTopic(body.topic);
  }

  if (body.liveUrl !== undefined) {
    const check = cleanPortfolioUrl(body.liveUrl);
    if (!check.ok) {
      return new Response(JSON.stringify({ error: check.error }), {
        status: 400,
        headers: JSON_HEADERS,
      });
    }
    patch.liveUrl = check.value;
  }

  if (body.collabOpen !== undefined) {
    patch.collabOpen = body.collabOpen === true || body.collabOpen === 1;
  }

  if (body.collabRoles !== undefined) {
    const raw = typeof body.collabRoles === 'string' ? body.collabRoles.trim().slice(0, 100) : '';
    patch.collabRoles = raw || null;
  }

  if (body.collabNote !== undefined) {
    const raw = typeof body.collabNote === 'string' ? body.collabNote.trim().slice(0, 200) : '';
    patch.collabNote = raw || null;
  }

  if (
    patch.topic === undefined &&
    patch.liveUrl === undefined &&
    patch.collabOpen === undefined &&
    patch.collabRoles === undefined &&
    patch.collabNote === undefined
  ) {
    return new Response(JSON.stringify({ error: 'Tidak ada perubahan untuk disimpan.' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const updated = await updateMemberProjectSettings(env.DB, projectId, user.username, patch);
  if (!updated) {
    return new Response(JSON.stringify({ error: 'Project tidak ditemukan atau bukan milik Anda.' }), {
      status: 404,
      headers: JSON_HEADERS,
    });
  }

  return new Response(JSON.stringify({ ok: true, projectId, ...patch }), {
    status: 200,
    headers: JSON_HEADERS,
  });
};
