import type { APIRoute } from 'astro';
import { getSessionUser } from '../../lib/auth';
import { getMemberByUsername } from '../../lib/db';

function generateKey(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `ok_live_${hex}`;
}

export const GET: APIRoute = async ({ cookies, locals }) => {
  const env = locals.runtime?.env;
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database unavailable' }), { status: 500 });
  }

  const session = await getSessionUser(cookies, env.SESSION_SECRET || '');
  if (!session) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const member = await getMemberByUsername(env.DB, session.username);
  if (!member) {
    return new Response(JSON.stringify({ error: 'Member not found' }), { status: 404 });
  }

  const row = await env.DB.prepare(
    'SELECT api_key, created_at, last_used_at FROM api_keys WHERE member_id = ? AND is_active = 1 ORDER BY id DESC LIMIT 1'
  )
    .bind(member.id)
    .first();

  return new Response(JSON.stringify({ apiKey: row?.api_key ?? null, createdAt: row?.created_at ?? null }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

export const POST: APIRoute = async ({ cookies, locals }) => {
  const env = locals.runtime?.env;
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database unavailable' }), { status: 500 });
  }

  const session = await getSessionUser(cookies, env.SESSION_SECRET || '');
  if (!session) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const member = await getMemberByUsername(env.DB, session.username);
  if (!member) {
    return new Response(JSON.stringify({ error: 'Member not found' }), { status: 404 });
  }

  const newKey = generateKey();

  await env.DB.prepare('UPDATE api_keys SET is_active = 0 WHERE member_id = ?').bind(member.id).run();
  await env.DB.prepare(
    'INSERT INTO api_keys (member_id, github_username, api_key, is_active) VALUES (?, ?, ?, 1)'
  )
    .bind(member.id, session.username, newKey)
    .run();

  return new Response(JSON.stringify({ apiKey: newKey }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
