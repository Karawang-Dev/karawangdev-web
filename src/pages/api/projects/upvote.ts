import type { APIRoute } from 'astro';
import { getSessionUser, resolveVoterKey } from '../../../lib/auth';
import { getRankedMemberProjects, toggleProjectUpvote } from '../../../lib/db';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

export const GET: APIRoute = async ({ locals, cookies }) => {
  const env = locals.runtime?.env;
  if (!env?.DB) {
    return new Response(JSON.stringify({ projects: [] }), { status: 200, headers: JSON_HEADERS });
  }

  const user = await getSessionUser(cookies, env.SESSION_SECRET);
  const voterKey = resolveVoterKey(cookies, user, { createIfMissing: false });
  const projects = await getRankedMemberProjects(env.DB, voterKey);

  return new Response(JSON.stringify({ projects, updatedAt: Date.now() }), {
    status: 200,
    headers: JSON_HEADERS,
  });
};

export const POST: APIRoute = async ({ request, locals, cookies, url }) => {
  const env = locals.runtime?.env;
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database belum terhubung.' }), {
      status: 500,
      headers: JSON_HEADERS,
    });
  }

  let body: { projectId?: unknown };
  try {
    body = (await request.json()) as { projectId?: unknown };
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

  const user = await getSessionUser(cookies, env.SESSION_SECRET);
  const voterKey = resolveVoterKey(cookies, user, {
    createIfMissing: true,
    isProd: url.protocol === 'https:',
  });

  try {
    const result = await toggleProjectUpvote(env.DB, projectId, voterKey, user?.username ?? null);
    if (!result.found) {
      return new Response(JSON.stringify({ error: 'Project tidak ditemukan.' }), {
        status: 404,
        headers: JSON_HEADERS,
      });
    }

    const projects = await getRankedMemberProjects(env.DB, voterKey);
    return new Response(
      JSON.stringify({
        ok: true,
        voted: result.voted,
        projectId,
        projects,
        updatedAt: Date.now(),
      }),
      { status: 200, headers: JSON_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database error';
    return new Response(JSON.stringify({ error: `Gagal memproses upvote: ${message}` }), {
      status: 500,
      headers: JSON_HEADERS,
    });
  }
};
