import type { APIRoute } from 'astro';
import { getSessionUser } from '../../lib/auth';
import { getMemberByUsername } from '../../lib/db';
import {
  computeExpiresAt,
  formatMaskedKey,
  generateApiKey,
  getKeyDisplayHint,
  hashApiKey,
  isValidExpiry,
  MAX_ACTIVE_API_KEYS,
  normalizeScopes,
  parseScopes,
  type ApiKeyExpiryId,
  type ApiKeySummary,
} from '../../lib/api-keys';

interface ApiKeyRow {
  id: number;
  name: string;
  key_prefix: string;
  key_last4: string;
  scopes: string;
  expires_at: string | null;
  created_at: string;
  last_used_at: string | null;
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function toSummary(row: ApiKeyRow): ApiKeySummary {
  return {
    id: row.id,
    name: row.name,
    keyPrefix: row.key_prefix,
    keyLast4: row.key_last4,
    maskedKey: formatMaskedKey(row.key_prefix, row.key_last4),
    scopes: parseScopes(row.scopes),
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
  };
}

export const GET: APIRoute = async ({ cookies, locals }) => {
  const env = locals.runtime?.env;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 500);

  const session = await getSessionUser(cookies, env.SESSION_SECRET || '');
  if (!session) return json({ error: 'Unauthorized' }, 401);

  const member = await getMemberByUsername(env.DB, session.username);
  if (!member) return json({ error: 'Member not found' }, 404);

  const result = await env.DB.prepare(
    `SELECT id, name, key_prefix, key_last4, scopes, expires_at, created_at, last_used_at
     FROM api_keys
     WHERE member_id = ? AND is_active = 1
     ORDER BY id DESC`
  )
    .bind(member.id)
    .all<ApiKeyRow>();

  const keys = (result.results ?? []).map(toSummary);

  return json({
    keys,
    maxKeys: MAX_ACTIVE_API_KEYS,
    activeCount: keys.length,
  });
};

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const env = locals.runtime?.env;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 500);

  const session = await getSessionUser(cookies, env.SESSION_SECRET || '');
  if (!session) return json({ error: 'Unauthorized' }, 401);

  const member = await getMemberByUsername(env.DB, session.username);
  if (!member) return json({ error: 'Member not found' }, 404);

  let body: { name?: unknown; scopes?: unknown; expiry?: unknown } = {};
  try {
    body = (await request.json()) as { name?: unknown; scopes?: unknown; expiry?: unknown };
  } catch {
    return json({ error: 'Payload JSON tidak valid.' }, 400);
  }

  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  if (name.length < 2 || name.length > 60) {
    return json({ error: 'Nama API key harus antara 2–60 karakter.' }, 400);
  }

  const scopes = normalizeScopes(body.scopes);
  if (scopes.length === 0) {
    return json({ error: 'Pilih minimal satu scope layanan.' }, 400);
  }

  const expiry: ApiKeyExpiryId = isValidExpiry(body.expiry) ? body.expiry : 'never';

  const countRow = await env.DB.prepare(
    'SELECT COUNT(*) AS cnt FROM api_keys WHERE member_id = ? AND is_active = 1'
  )
    .bind(member.id)
    .first<{ cnt: number }>();

  if ((countRow?.cnt ?? 0) >= MAX_ACTIVE_API_KEYS) {
    return json(
      { error: `Maksimal ${MAX_ACTIVE_API_KEYS} API key aktif. Revoke key lama terlebih dahulu.` },
      400
    );
  }

  const rawKey = generateApiKey();
  const keyHash = await hashApiKey(rawKey);
  const { keyPrefix, keyLast4 } = getKeyDisplayHint(rawKey);
  const expiresAt = computeExpiresAt(expiry);
  const scopesJson = JSON.stringify(scopes);

  const insert = await env.DB.prepare(
    `INSERT INTO api_keys (member_id, github_username, name, key_hash, key_prefix, key_last4, scopes, is_active, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
  )
    .bind(member.id, session.username, name, keyHash, keyPrefix, keyLast4, scopesJson, expiresAt)
    .run();

  const insertedId = Number(insert.meta?.last_row_id ?? 0);
  const row = insertedId
    ? await env.DB.prepare(
        `SELECT id, name, key_prefix, key_last4, scopes, expires_at, created_at, last_used_at
         FROM api_keys WHERE id = ? LIMIT 1`
      )
        .bind(insertedId)
        .first<ApiKeyRow>()
    : null;

  return json(
    {
      apiKey: rawKey,
      key: row
        ? toSummary(row)
        : {
            id: insertedId,
            name,
            keyPrefix,
            keyLast4,
            maskedKey: formatMaskedKey(keyPrefix, keyLast4),
            scopes,
            expiresAt,
            createdAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
            lastUsedAt: null,
          },
    },
    201
  );
};

export const DELETE: APIRoute = async ({ request, url, cookies, locals }) => {
  const env = locals.runtime?.env;
  if (!env?.DB) return json({ error: 'Database unavailable' }, 500);

  const session = await getSessionUser(cookies, env.SESSION_SECRET || '');
  if (!session) return json({ error: 'Unauthorized' }, 401);

  const member = await getMemberByUsername(env.DB, session.username);
  if (!member) return json({ error: 'Member not found' }, 404);

  let rawId = url.searchParams.get('id');
  if (!rawId) {
    try {
      const body = (await request.json()) as { id?: unknown };
      if (body?.id != null) rawId = String(body.id);
    } catch {}
  }

  const keyId = Number(rawId);
  if (!Number.isInteger(keyId) || keyId <= 0) {
    return json({ error: 'ID API key tidak valid.' }, 400);
  }

  const result = await env.DB.prepare(
    `UPDATE api_keys
     SET is_active = 0, revoked_at = datetime('now')
     WHERE id = ? AND member_id = ? AND is_active = 1`
  )
    .bind(keyId, member.id)
    .run();

  if (!result.meta?.changes) {
    return json({ error: 'API key tidak ditemukan atau sudah di-revoke.' }, 404);
  }

  return json({ ok: true, id: keyId });
};
