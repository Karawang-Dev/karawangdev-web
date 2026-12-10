import type { APIRoute } from 'astro';
import { getSessionUser } from '../../../lib/auth';
import { fetchGithubLandingSeed } from '../../../lib/projectPage';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

export const GET: APIRoute = async ({ url, locals, cookies }) => {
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

  const projectId = Number(url.searchParams.get('projectId'));
  if (!Number.isInteger(projectId) || projectId <= 0) {
    return new Response(JSON.stringify({ error: 'ID project tidak valid.' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const proj = await env.DB.prepare(
    `SELECT id, name, description, repo_url
     FROM projects
     WHERE id = ? AND is_active = 1 AND LOWER(author_username) = LOWER(?)
     LIMIT 1`
  )
    .bind(projectId, user.username)
    .first<{ id: number; name: string; description: string; repo_url: string }>();

  if (!proj) {
    return new Response(JSON.stringify({ error: 'Project tidak ditemukan atau bukan milik Anda.' }), {
      status: 404,
      headers: JSON_HEADERS,
    });
  }

  const seed = await fetchGithubLandingSeed(proj.repo_url, proj.description);
  return new Response(JSON.stringify({ ok: true, seed }), {
    status: 200,
    headers: JSON_HEADERS,
  });
};
