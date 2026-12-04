export interface FeaturedRepo {
  name: string;
  description: string;
  repo_url: string;
  tech_stack: string;
  stars?: number;
}

export interface MemberTier {
  key: 'genesis' | 'early' | 'builder';
  label: string;
  shortLabel: string;
  accentHex: string;
}

export const KARAWANG_ZONES = [
  'Karawang Barat',
  'Karawang Timur',
  'Telukjambe Timur',
  'Telukjambe Barat',
  'KIIC / Suryacipta',
  'Klari',
  'Cikampek',
  'Purwasari',
  'Kotabaru',
  'Rengasdengklok',
  'Karawang',
] as const;

export function formatMemberNumber(id: number): string {
  const safeId = Math.max(1, Math.floor(id || 1));
  return `#${String(safeId).padStart(3, '0')}`;
}

export function formatMemberCode(id: number): string {
  return `KRW-DEV-${formatMemberNumber(id)}`;
}

export function getMemberTier(id: number): MemberTier {
  if (id <= 10) {
    return {
      key: 'genesis',
      label: 'GENESIS // FOUNDING',
      shortLabel: 'GENESIS',
      accentHex: '#f59e0b',
    };
  }
  if (id <= 50) {
    return {
      key: 'early',
      label: 'BATCH 01 // EARLY',
      shortLabel: 'BATCH 01',
      accentHex: '#10b981',
    };
  }
  return {
    key: 'builder',
    label: 'KARAWANG COLLECTIVE',
    shortLabel: 'MEMBER',
    accentHex: '#059669',
  };
}

export function parseSkills(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 8);
}

export function parseFeaturedRepos(raw: string | null | undefined): FeaturedRepo[] | null {
  if (raw === null || raw === undefined) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed
      .filter((item): item is FeaturedRepo => Boolean(item && typeof item.name === 'string' && typeof item.repo_url === 'string'))
      .map((item) => ({
        name: item.name.trim().slice(0, 80),
        description: String(item.description ?? '').trim().slice(0, 240),
        repo_url: item.repo_url.trim(),
        tech_stack: String(item.tech_stack ?? '').trim().slice(0, 120),
        stars: typeof item.stars === 'number' ? item.stars : undefined,
      }));
  } catch {
    return null;
  }
}

export function formatJoinDate(raw: string | null | undefined): string {
  if (!raw) return '2026';
  const iso = raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 10);
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export interface BuilderScoreInput {
  projectCount: number;
  upvotesReceived: number;
  upvotesGiven: number;
  hasCompleteProfile: boolean;
}

export interface BuilderScoreBreakdown {
  score: number;
  projectPoints: number;
  upvotePoints: number;
  supportPoints: number;
  profilePoints: number;
}

export function computeBuilderScore(input: BuilderScoreInput): BuilderScoreBreakdown {
  const projectPoints = input.projectCount * 30;
  const upvotePoints = input.upvotesReceived * 10;
  const supportPoints = input.upvotesGiven * 3;
  const profilePoints = input.hasCompleteProfile ? 5 : 0;
  return {
    score: projectPoints + upvotePoints + supportPoints + profilePoints,
    projectPoints,
    upvotePoints,
    supportPoints,
    profilePoints,
  };
}
