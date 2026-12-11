import type { APIRoute } from 'astro';
import { getSessionUser } from '../../../lib/auth';
import {
  addProjectFeedback,
  deleteProjectFeedback,
  getProjectFeedback,
  isMemberAdmin,
  type ProjectFeedbackTag,
} from '../../../lib/db';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

const VALID_TAGS = new Set<ProjectFeedbackTag>(['praise', 'suggestion', 'collab', 'bug']);

export const GET: APIRoute = async ({ url, locals }) => {
  const db = locals.runtime?.env?.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'Database belum siap.' }), {
      status: 500,
      headers: JSON_HEADERS,
    });
  }

  const projectId = Number(url.searchParams.get('projectId'));
  if (!Number.isInteger(projectId) || projectId <= 0) {
    return new Response(JSON.stringify({ error: 'ID project tidak valid.' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const items = await getProjectFeedback(db, projectId, 40);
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
    return new Response(JSON.stringify({ error: 'Login dengan GitHub dulu untuk memberi feedback.' }), {
      status: 401,
      headers: JSON_HEADERS,
    });
  }

  let body: {
    action?: unknown;
    feedbackId?: unknown;
    projectId?: unknown;
    tag?: unknown;
    message?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return new Response(JSON.stringify({ error: 'Format payload tidak valid.' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const action = String(body.action ?? 'create').trim().toLowerCase();
  const projectId = Number(body.projectId);
  if (!Number.isInteger(projectId) || projectId <= 0) {
    return new Response(JSON.stringify({ error: 'ID project tidak valid.' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  if (action === 'delete') {
    const feedbackId = Number(body.feedbackId);
    if (!Number.isInteger(feedbackId) || feedbackId <= 0) {
      return new Response(JSON.stringify({ error: 'ID feedback tidak valid.' }), {
        status: 400,
        headers: JSON_HEADERS,
      });
    }
    const admin = await isMemberAdmin(env.DB, user.id);
    const deleted = await deleteProjectFeedback(env.DB, feedbackId, user.id, admin);
    if (!deleted) {
      return new Response(JSON.stringify({ error: 'Tidak punya izin menghapus feedback ini.' }), {
        status: 403,
        headers: JSON_HEADERS,
      });
    }
    const items = await getProjectFeedback(env.DB, projectId, 40);
    return new Response(JSON.stringify({ ok: true, items }), {
      status: 200,
      headers: JSON_HEADERS,
    });
  }

  const rawTag = String(body.tag ?? 'praise').trim().toLowerCase() as ProjectFeedbackTag;
  const tag: ProjectFeedbackTag = VALID_TAGS.has(rawTag) ? rawTag : 'praise';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (message.length < 6 || message.length > 400) {
    return new Response(
      JSON.stringify({ error: 'Feedback harus berisi 6 sampai 400 karakter.' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  const exists = await env.DB
    .prepare('SELECT id FROM projects WHERE id = ? AND is_active = 1 LIMIT 1')
    .bind(projectId)
    .first<{ id: number }>();

  if (!exists) {
    return new Response(JSON.stringify({ error: 'Project tidak ditemukan.' }), {
      status: 404,
      headers: JSON_HEADERS,
    });
  }

  await addProjectFeedback(env.DB, {
    projectId,
    memberId: user.id,
    tag,
    message,
  });

  const items = await getProjectFeedback(env.DB, projectId, 40);
  return new Response(JSON.stringify({ ok: true, items }), {
    status: 201,
    headers: JSON_HEADERS,
  });
};
