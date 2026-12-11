import type { APIRoute } from 'astro';
import { getSessionUser } from '../../lib/auth';
import {
  createDevlog,
  deleteDevlog,
  getRecentDevlogs,
  isMemberAdmin,
  type DevlogMood,
} from '../../lib/db';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

const VALID_MOODS = new Set<DevlogMood>(['shipping', 'wfc', 'til', 'stuck']);

export const GET: APIRoute = async ({ locals }) => {
  const db = locals.runtime?.env?.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'Database belum siap.' }), {
      status: 500,
      headers: JSON_HEADERS,
    });
  }
  const items = await getRecentDevlogs(db, { limit: 50 });
  return new Response(JSON.stringify({ ok: true, items }), {
    status: 200,
    headers: JSON_HEADERS,
  });
};

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const env = locals.runtime?.env;
  if (!env?.DB || !env?.SESSION_SECRET) {
    return new Response(JSON.stringify({ error: 'Server belum dikonfigurasi.' }), {
      status: 500,
      headers: JSON_HEADERS,
    });
  }

  const user = await getSessionUser(cookies, env.SESSION_SECRET);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Login dengan GitHub dulu untuk menulis devlog.' }), {
      status: 401,
      headers: JSON_HEADERS,
    });
  }

  let body: {
    action?: unknown;
    id?: unknown;
    mood?: unknown;
    location?: unknown;
    projectId?: unknown;
    content?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return new Response(JSON.stringify({ error: 'Payload tidak valid.' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const action = String(body.action ?? 'create').trim().toLowerCase();

  if (action === 'delete') {
    const devlogId = Number(body.id);
    if (!Number.isInteger(devlogId) || devlogId <= 0) {
      return new Response(JSON.stringify({ error: 'ID devlog tidak valid.' }), {
        status: 400,
        headers: JSON_HEADERS,
      });
    }
    const admin = await isMemberAdmin(env.DB, user.id);
    const deleted = await deleteDevlog(env.DB, devlogId, user.id, admin);
    if (!deleted) {
      return new Response(JSON.stringify({ error: 'Tidak punya izin menghapus devlog ini.' }), {
        status: 403,
        headers: JSON_HEADERS,
      });
    }
    const items = await getRecentDevlogs(env.DB, { limit: 50 });
    return new Response(JSON.stringify({ ok: true, items }), {
      status: 200,
      headers: JSON_HEADERS,
    });
  }

  const rawMood = String(body.mood ?? 'shipping').trim().toLowerCase() as DevlogMood;
  const mood: DevlogMood = VALID_MOODS.has(rawMood) ? rawMood : 'shipping';
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  const location =
    typeof body.location === 'string' && body.location.trim()
      ? body.location.trim().slice(0, 48)
      : null;

  if (content.length < 6 || content.length > 280) {
    return new Response(
      JSON.stringify({ error: 'Devlog harus berisi 6 sampai 280 karakter.' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  let projectId: number | null = null;
  if (body.projectId !== null && body.projectId !== undefined && String(body.projectId).trim() !== '') {
    const candidate = Number(body.projectId);
    if (!Number.isInteger(candidate) || candidate <= 0) {
      return new Response(JSON.stringify({ error: 'Project tidak valid.' }), {
        status: 400,
        headers: JSON_HEADERS,
      });
    }
    const ownProj = await env.DB
      .prepare(
        `SELECT id FROM projects
         WHERE id = ? AND is_active = 1 AND LOWER(author_username) = LOWER(?)
         LIMIT 1`
      )
      .bind(candidate, user.username)
      .first<{ id: number }>();
    if (!ownProj) {
      return new Response(JSON.stringify({ error: 'Project tidak ditemukan pada akunmu.' }), {
        status: 403,
        headers: JSON_HEADERS,
      });
    }
    projectId = ownProj.id;
  }

  await createDevlog(env.DB, {
    memberId: user.id,
    projectId,
    mood,
    location,
    content,
  });

  const items = await getRecentDevlogs(env.DB, { limit: 50 });
  return new Response(JSON.stringify({ ok: true, items }), {
    status: 201,
    headers: JSON_HEADERS,
  });
};
