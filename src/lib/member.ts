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

export type MemberAffiliationKey = 'native' | 'resident' | 'remote';

export interface MemberAffiliationMeta {
  key: MemberAffiliationKey;
  label: string;
  shortLabel: string;
  badgeCode: string;
  description: string;
  defaultZone: string;
  pillClass: string;
}

export const MEMBER_AFFILIATIONS: readonly MemberAffiliationMeta[] = [
  {
    key: 'native',
    label: 'Asli Karawang',
    shortLabel: 'ASLI KRW',
    badgeCode: 'NATIVE // KRW',
    description: 'Lahir, besar, atau berdomisili tetap di Kabupaten Karawang.',
    defaultZone: 'Karawang',
    pillClass:
      'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  {
    key: 'resident',
    label: 'Kuliah / Kerja di Karawang',
    shortLabel: 'STAY KRW',
    badgeCode: 'STAY // KRW',
    description: 'Merantau sementara untuk kuliah atau bekerja di perusahaan/kawasan industri Karawang.',
    defaultZone: 'Telukjambe Timur',
    pillClass:
      'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  {
    key: 'remote',
    label: 'Luar Karawang',
    shortLabel: 'LUAR KRW',
    badgeCode: 'REMOTE // ID',
    description: 'Berdomisili di luar Karawang, ikut berkolaborasi dan berkontribusi di ekosistem KarawangDev.',
    defaultZone: 'Luar Karawang',
    pillClass:
      'border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  },
] as const;

export function isValidAffiliation(raw: unknown): raw is MemberAffiliationKey {
  return raw === 'native' || raw === 'resident' || raw === 'remote';
}

export function getMemberAffiliation(
  raw: string | null | undefined
): MemberAffiliationMeta | null {
  if (!isValidAffiliation(raw)) return null;
  return MEMBER_AFFILIATIONS.find((item) => item.key === raw) ?? null;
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
  'Luar Karawang',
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

export const REFERRAL_SIGNUP_POINTS = 5;
export const REFERRAL_PROFILE_BONUS_POINTS = 10;
export const REFERRAL_MAX_POINTS = 150;

export interface BuilderScoreInput {
  projectCount: number;
  upvotesReceived: number;
  upvotesGiven: number;
  hasCompleteProfile: boolean;
  referralCount?: number;
  completedReferralCount?: number;
}

export interface BuilderScoreBreakdown {
  score: number;
  projectPoints: number;
  upvotePoints: number;
  supportPoints: number;
  profilePoints: number;
  referralPoints: number;
}

export function computeReferralPoints(
  referralCount: number,
  completedReferralCount: number
): number {
  const safeCount = Math.max(0, Math.floor(referralCount || 0));
  const safeCompleted = Math.min(safeCount, Math.max(0, Math.floor(completedReferralCount || 0)));
  const raw =
    safeCount * REFERRAL_SIGNUP_POINTS + safeCompleted * REFERRAL_PROFILE_BONUS_POINTS;
  return Math.min(REFERRAL_MAX_POINTS, raw);
}

export function computeBuilderScore(input: BuilderScoreInput): BuilderScoreBreakdown {
  const projectPoints = input.projectCount * 30;
  const upvotePoints = input.upvotesReceived * 10;
  const supportPoints = input.upvotesGiven * 3;
  const profilePoints = input.hasCompleteProfile ? 5 : 0;
  const referralPoints = computeReferralPoints(
    input.referralCount ?? 0,
    input.completedReferralCount ?? 0
  );
  return {
    score: projectPoints + upvotePoints + supportPoints + profilePoints + referralPoints,
    projectPoints,
    upvotePoints,
    supportPoints,
    profilePoints,
    referralPoints,
  };
}
