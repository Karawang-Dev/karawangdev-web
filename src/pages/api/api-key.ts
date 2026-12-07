import type { APIRoute } from 'astro';
import { getSessionUser } from '../../lib/auth';
import { getMemberByUsername } from '../../lib/db';

const BASE62_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const KEY_PREFIX = 'karawangdev_';
const KEY_RANDOM_LENGTH = 24;

function generateKey(): string {
  // Rejection-sample random bytes < 248 (62 * 4) so every Base62 character is unbiased.
  let token = '';
  const buf = new Uint8Array(32);
  while (token.length < KEY_RANDOM_LENGTH) {
    crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length && token.length < KEY_RANDOM_LENGTH; i++) {
      if (buf[i] < 248) {
        token += BASE62_ALPHABET[buf[i] % 62];
      }
    }
  }
  return `${KEY_PREFIX}${token}`;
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
