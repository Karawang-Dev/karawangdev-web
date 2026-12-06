import type { AstroCookies } from 'astro';

export interface SessionUser {
  id: number;
  githubId: number;
  username: string;
  name: string | null;
  avatarUrl: string | null;
}

const SESSION_COOKIE = 'kd_session';
const OAUTH_STATE_COOKIE = 'kd_oauth_state';
const OAUTH_NEXT_COOKIE = 'kd_oauth_next';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacKey(secret: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signSession(user: SessionUser, secret: string): Promise<string> {
  const payload = {
    user,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE,
  };
  const encoder = new TextEncoder();
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await getHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64));
  return `${payloadB64}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function verifySession(token: string, secret: string): Promise<SessionUser | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;

  try {
    const encoder = new TextEncoder();
    const key = await getHmacKey(secret);
    const sigBytes = fromBase64Url(sigB64);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes as BufferSource,
      encoder.encode(payloadB64)
    );
    if (!valid) return null;

    const decoded = new TextDecoder().decode(fromBase64Url(payloadB64));
    const parsed = JSON.parse(decoded) as { user: SessionUser; exp: number };
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed.user;
  } catch {
    return null;
  }
}

export async function getSessionUser(
  cookies: AstroCookies,
  secret: string | undefined
): Promise<SessionUser | null> {
  if (!secret) return null;
  const token = cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token, secret);
}

export function setSessionCookie(cookies: AstroCookies, token: string, isProd: boolean): void {
  cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });
}

export function clearSessionCookie(cookies: AstroCookies): void {
  cookies.delete(SESSION_COOKIE, { path: '/' });
}

export function setOAuthStateCookie(cookies: AstroCookies, state: string, isProd: boolean): void {
  cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  });
}

export function consumeOAuthStateCookie(cookies: AstroCookies): string | undefined {
  const value = cookies.get(OAUTH_STATE_COOKIE)?.value;
  cookies.delete(OAUTH_STATE_COOKIE, { path: '/' });
  return value;
}

export function sanitizeNextPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.length > 160) {
    return null;
  }
  return trimmed;
}

export function setOAuthNextCookie(cookies: AstroCookies, nextPath: string, isProd: boolean): void {
  const safe = sanitizeNextPath(nextPath);
  if (!safe) return;
  cookies.set(OAUTH_NEXT_COOKIE, safe, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  });
}

export function consumeOAuthNextCookie(cookies: AstroCookies): string | null {
  const value = cookies.get(OAUTH_NEXT_COOKIE)?.value;
  cookies.delete(OAUTH_NEXT_COOKIE, { path: '/' });
  return sanitizeNextPath(value);
}

const VOTER_COOKIE = 'kd_voter_id';

/** Returns a stable voter identifier for authenticated members or persistent anonymous browsers. */
export function resolveVoterKey(
  cookies: AstroCookies,
  user: SessionUser | null,
  options?: { createIfMissing?: boolean; isProd?: boolean }
): string {
  if (user) {
    return `gh:${user.id}`;
  }
  const existing = cookies.get(VOTER_COOKIE)?.value;
  if (existing && /^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
    return `anon:${existing}`;
  }
  if (!options?.createIfMissing) {
    return '';
  }

  const generated = crypto.randomUUID();
  cookies.set(VOTER_COOKIE, generated, {
    httpOnly: true,
    secure: Boolean(options.isProd),
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
  return `anon:${generated}`;
}

const REFERRAL_COOKIE = 'kd_ref';
const REFERRAL_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export function sanitizeReferralUsername(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/^@+/, '');
  if (!/^[a-zA-Z0-9-]{1,39}$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function setReferralCookie(
  cookies: AstroCookies,
  username: string | null | undefined,
  isProd: boolean
): string | null {
  const safe = sanitizeReferralUsername(username);
  if (!safe) return null;
  cookies.set(REFERRAL_COOKIE, safe, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: REFERRAL_MAX_AGE,
  });
  return safe;
}

export function getReferralCookie(cookies: AstroCookies): string | null {
  return sanitizeReferralUsername(cookies.get(REFERRAL_COOKIE)?.value);
}

export function clearReferralCookie(cookies: AstroCookies): void {
  cookies.delete(REFERRAL_COOKIE, { path: '/' });
}
