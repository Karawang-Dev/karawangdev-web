import type { AstroCookies } from 'astro';
import { getSessionUser, type SessionUser } from './auth';
import { isMemberAdmin } from './db';

export function jsonResponse(payload: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function cleanHttpUrl(value: unknown, maxLen: number = 240): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, maxLen);
  if (!trimmed) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;
  return trimmed;
}

export function cleanActionUrl(value: unknown, maxLen: number = 240): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, maxLen);
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

export function cleanRequiredText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function cleanOptionalText(value: unknown, maxLen: number): string | null {
  const cleaned = cleanRequiredText(value, maxLen);
  return cleaned.length > 0 ? cleaned : null;
}

export async function requireAdminApi(
  cookies: AstroCookies,
  runtimeEnv: Env | undefined
): Promise<
  | { ok: true; db: D1Database; user: SessionUser }
  | { ok: false; response: Response }
> {
  if (!runtimeEnv?.DB || !runtimeEnv?.SESSION_SECRET) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Database atau SESSION_SECRET belum dikonfigurasi.' }, 500),
    };
  }

  const user = await getSessionUser(cookies, runtimeEnv.SESSION_SECRET);
  if (!user) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Login dengan GitHub terlebih dahulu.' }, 401),
    };
  }

  const allowed = await isMemberAdmin(runtimeEnv.DB, user.id);
  if (!allowed) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Akses ditolak: akun ini bukan admin.' }, 403),
    };
  }

  return { ok: true, db: runtimeEnv.DB, user };
}

export async function requireCronOrAdmin(
  request: Request,
  cookies: AstroCookies,
  runtimeEnv: Env | undefined
): Promise<
  | { ok: true; env: Env; db: D1Database; viaCron: boolean }
  | { ok: false; response: Response }
> {
  if (!runtimeEnv?.DB) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Database belum dikonfigurasi.' }, 500),
    };
  }

  const cronSecret = runtimeEnv.CRON_SECRET?.trim();
  const authHeader = request.headers.get('authorization') ?? '';
  const isCronAuthorized = Boolean(
    cronSecret && cronSecret.length >= 16 && authHeader === `Bearer ${cronSecret}`
  );

  if (isCronAuthorized) {
    return { ok: true, env: runtimeEnv, db: runtimeEnv.DB, viaCron: true };
  }

  const guard = await requireAdminApi(cookies, runtimeEnv);
  if (!guard.ok) return guard;
  return { ok: true, env: runtimeEnv, db: guard.db, viaCron: false };
}
