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

  let body: { projectId?: unknown; topic?: unknown; liveUrl?: unknown };
  try {
    body = (await request.json()) as { projectId?: unknown; topic?: unknown; liveUrl?: unknown };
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

  const patch: { topic?: ReturnType<typeof normalizeShowcaseTopic>; liveUrl?: string | null } = {};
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

  if (patch.topic === undefined && patch.liveUrl === undefined) {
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
