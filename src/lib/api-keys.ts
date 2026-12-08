export const MAX_ACTIVE_API_KEYS = 5;
export const API_KEY_PREFIX = 'karawangdev_';
export const API_KEY_RANDOM_LENGTH = 24;

const BASE62_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

export const API_KEY_SCOPES = [
  {
    id: 'all',
    label: 'Full Access (Semua Layanan)',
    badge: 'all',
    description: 'Akses penuh ke seluruh layanan & endpoint KarawangDev saat ini dan mendatang.',
  },
  {
    id: 'open-karawang:read',
    label: 'Open Karawang API',
    badge: 'open-karawang:read',
    description: 'Akses dataset publik & API statistik Karawang (open.karawangdev.com).',
  },
  {
    id: 'kara-ai:chat',
    label: 'Kara AI Gateway',
    badge: 'kara-ai:chat',
    description: 'Akses endpoint inference LLM gratis kompatibel OpenAI (ai.karawangdev.com).',
  },
  {
    id: 'community:read',
    label: 'Community API',
    badge: 'community:read',
    description: 'Akses API ekosistem komunitas, direktori member, dan leaderboard.',
  },
] as const;

export type ApiKeyScopeId = (typeof API_KEY_SCOPES)[number]['id'];

export const API_KEY_EXPIRY_OPTIONS = [
  { id: 'never', label: 'Tanpa Kedaluwarsa', days: null },
  { id: '30d', label: '30 Hari', days: 30 },
  { id: '90d', label: '90 Hari', days: 90 },
  { id: '365d', label: '1 Tahun', days: 365 },
] as const;

export type ApiKeyExpiryId = (typeof API_KEY_EXPIRY_OPTIONS)[number]['id'];

export interface ApiKeySummary {
  id: number;
  name: string;
  keyPrefix: string;
  keyLast4: string;
  maskedKey: string;
  scopes: ApiKeyScopeId[];
  expiresAt: string | null;
  createdAt: string;
  lastUsedAt: string | null;
}

const VALID_SCOPE_IDS = new Set<string>(API_KEY_SCOPES.map((s) => s.id));
const EXPIRY_DAY_MAP: Record<ApiKeyExpiryId, number | null> = {
  never: null,
  '30d': 30,
  '90d': 90,
  '365d': 365,
};

export function generateApiKey(): string {
  // Rejection-sample random bytes < 248 (62 * 4) so every Base62 character is unbiased.
  let token = '';
  const buf = new Uint8Array(32);
  while (token.length < API_KEY_RANDOM_LENGTH) {
    crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length && token.length < API_KEY_RANDOM_LENGTH; i++) {
      if (buf[i] < 248) {
        token += BASE62_ALPHABET[buf[i] % 62];
      }
    }
  }
  return `${API_KEY_PREFIX}${token}`;
}

export async function hashApiKey(rawKey: string): Promise<string> {
  const bytes = new TextEncoder().encode(rawKey);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getKeyDisplayHint(rawKey: string): { keyPrefix: string; keyLast4: string } {
  return {
    keyPrefix: rawKey.slice(0, API_KEY_PREFIX.length + 4),
    keyLast4: rawKey.slice(-4),
  };
}

export function formatMaskedKey(keyPrefix: string, keyLast4: string): string {
  return `${keyPrefix}••••••••${keyLast4}`;
}

export function normalizeScopes(input: unknown): ApiKeyScopeId[] {
  if (!Array.isArray(input)) return [];
  const unique: ApiKeyScopeId[] = [];
  for (const item of input) {
    if (typeof item === 'string' && VALID_SCOPE_IDS.has(item) && !unique.includes(item as ApiKeyScopeId)) {
      unique.push(item as ApiKeyScopeId);
    }
  }
  if (unique.includes('all')) return ['all'];
  return unique;
}

export function parseScopes(raw: string | null | undefined): ApiKeyScopeId[] {
  if (!raw) return ['all'];
  try {
    const parsed = JSON.parse(raw);
    const normalized = normalizeScopes(parsed);
    return normalized.length > 0 ? normalized : ['all'];
  } catch {
    return ['all'];
  }
}

export function computeExpiresAt(expiry: ApiKeyExpiryId): string | null {
  const days = EXPIRY_DAY_MAP[expiry] ?? null;
  if (!days) return null;
  const target = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  // Match SQLite datetime('now') UTC format ("YYYY-MM-DD HH:MM:SS") for lexical comparisons.
  return target.toISOString().slice(0, 19).replace('T', ' ');
}

export function isValidExpiry(value: unknown): value is ApiKeyExpiryId {
  return typeof value === 'string' && value in EXPIRY_DAY_MAP;
}

export function isApiKeyExpired(expiresAt: string | null | undefined): boolean {
  if (!expiresAt) return false;
  const iso = expiresAt.includes('T') ? expiresAt : `${expiresAt.replace(' ', 'T')}Z`;
  const ts = Date.parse(iso);
  return Number.isFinite(ts) && ts <= Date.now();
}

export function getScopeBadgeLabel(scope: ApiKeyScopeId): string {
  return API_KEY_SCOPES.find((s) => s.id === scope)?.badge ?? scope;
}
