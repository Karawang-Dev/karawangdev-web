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

export type MemberAvailabilityKey = 'open_to_work' | 'freelance' | 'mentoring' | 'collab';

export interface MemberAvailabilityMeta {
  key: MemberAvailabilityKey;
  label: string;
  shortLabel: string;
  description: string;
  pillClass: string;
}

export const MEMBER_AVAILABILITIES: readonly MemberAvailabilityMeta[] = [
  {
    key: 'open_to_work',
    label: 'Open to Work',
    shortLabel: 'OPEN TO WORK',
    description: 'Siap bergabung full-time atau kontrak di tim engineering.',
    pillClass:
      'border-emerald-500/45 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  },
  {
    key: 'freelance',
    label: 'Open Freelance',
    shortLabel: 'FREELANCE',
    description: 'Tersedia untuk proyek lepas, MVP produk, atau konsultasi teknis.',
    pillClass:
      'border-amber-500/45 bg-amber-500/15 text-amber-800 dark:text-amber-300',
  },
  {
    key: 'mentoring',
    label: 'Open Mentoring',
    shortLabel: 'MENTORING',
    description: 'Terbuka untuk review kode, diskusi arsitektur, dan mentoring.',
    pillClass:
      'border-violet-500/45 bg-violet-500/15 text-violet-700 dark:text-violet-300',
  },
  {
    key: 'collab',
    label: 'Cari Collab',
    shortLabel: 'CARI COLLAB',
    description: 'Mencari partner side-project, hackathon, atau open-source.',
    pillClass:
      'border-sky-500/45 bg-sky-500/15 text-sky-700 dark:text-sky-300',
  },
] as const;

export function isValidAvailability(raw: unknown): raw is MemberAvailabilityKey {
  return (
    raw === 'open_to_work' ||
    raw === 'freelance' ||
    raw === 'mentoring' ||
    raw === 'collab'
  );
}

export function getMemberAvailability(
  raw: string | null | undefined
): MemberAvailabilityMeta | null {
  if (!isValidAvailability(raw)) return null;
  return MEMBER_AVAILABILITIES.find((item) => item.key === raw) ?? null;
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

export const BUILDER_VIBE_PRESETS = [
  'Lagi Push ke Prod',
  'Butuh Kopi',
  'Mode Ngulik',
  'Open Collab',
  'Anti Macet Pantura',
  'Ship It Friday',
] as const;

export interface CodingShiftStatus {
  code: string;
  label: string;
  hourWib: number;
}

/**
 * Computes the current Karawang industrial-inspired coding shift in WIB (UTC+7).
 */
export function getKarawangCodingShift(now: Date = new Date()): CodingShiftStatus {
  const wibHour = (now.getUTCHours() + 7) % 24;
  if (wibHour >= 6 && wibHour < 15) {
    return { code: 'SHIFT 1 // PAGI PRODUKTIF', label: 'Shift 1 · Pagi Produktif', hourWib: wibHour };
  }
  if (wibHour >= 15 && wibHour < 22) {
    return { code: 'SHIFT 2 // LEMBUR KOPI', label: 'Shift 2 · Lembur Kopi', hourWib: wibHour };
  }
  return { code: 'SHIFT 3 // KALONG DEPLOY', label: 'Shift 3 · Kalong Deploy', hourWib: wibHour };
}

export interface DeveloperArchetype {
  code: string;
  title: string;
  tagline: string;
  badgeClass: string;
}

/**
 * Generates a deterministic developer archetype title from project topics, tech stacks, skills, and role.
 */
export function getDeveloperArchetype(input: {
  topics?: string[];
  techStacks?: Array<string | null | undefined>;
  skills?: string[];
  role?: string | null;
}): DeveloperArchetype {
  const topics = (input.topics ?? []).map((t) => t.toLowerCase()).filter(Boolean);
  const counts = new Map<string, number>();
  for (const t of topics) {
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  const distinctTopics = new Set(topics.filter((t) => t !== 'other'));
  const combinedText = [
    ...(input.techStacks ?? []),
    ...(input.skills ?? []),
    input.role ?? '',
  ]
    .join(' ')
    .toLowerCase();

  if (distinctTopics.size >= 3) {
    return {
      code: 'ARCH // POLYGLOT',
      title: 'Fullstack Palugada',
      tagline: 'Dari firmware sampai UI, semua ditabrak asal jalan di prod.',
      badgeClass:
        'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:border-amber-400/40 dark:text-amber-300',
    };
  }

  if ((counts.get('iot') ?? 0) >= 1) {
    return {
      code: 'ARCH // HARDWARE',
      title: 'Pawang Kabel & Modbus',
      tagline: 'Menjinakkan ESP32, sensor, dan protokol industri.',
      badgeClass:
        'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:border-amber-400/40 dark:text-amber-300',
    };
  }

  if ((counts.get('game') ?? 0) >= 1 || /\bgodot|unity|game\b/.test(combinedText)) {
    return {
      code: 'ARCH // INTERACTIVE',
      title: 'Arsitek Dunia Pixel',
      tagline: 'Merakit mekanik game, shader, dan dunia interaktif.',
      badgeClass:
        'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:border-rose-400/40 dark:text-rose-300',
    };
  }

  if ((counts.get('ai') ?? 0) >= 1 && ((counts.get('cli') ?? 0) >= 1 || /\bagent|llm|ai\b/.test(combinedText))) {
    return {
      code: 'ARCH // AI OPS',
      title: 'Peternak AI Agent',
      tagline: 'Mengorkestrasi LLM lokal, subagent, dan otomasi cerdas.',
      badgeClass:
        'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:border-violet-400/40 dark:text-violet-300',
    };
  }

  if ((counts.get('apps') ?? 0) >= 1 || /\bswift|flutter|dart|kotlin|macos\b/.test(combinedText)) {
    return {
      code: 'ARCH // NATIVE',
      title: 'Pengabdi Native 60 FPS',
      tagline: 'Meracik aplikasi desktop & mobile yang mulus tanpa lag.',
      badgeClass:
        'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:border-indigo-400/40 dark:text-indigo-300',
    };
  }

  if ((counts.get('cli') ?? 0) >= 1 || /\bcli|terminal|rust|devops\b/.test(combinedText)) {
    return {
      code: 'ARCH // DEVTOOLS',
      title: 'Penyihir Terminal',
      tagline: 'Hidup di tmux, skrip cepat, dan perkakas developer.',
      badgeClass:
        'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/40 dark:text-emerald-300',
    };
  }

  if ((counts.get('web') ?? 0) >= 1 || /\bweb|react|astro|go|api|backend|frontend\b/.test(combinedText)) {
    return {
      code: 'ARCH // WEB CRAFT',
      title: 'Arsitek Web & API',
      tagline: 'Merangkai endpoint kencang dan antarmuka modern.',
      badgeClass:
        'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:border-sky-400/40 dark:text-sky-300',
    };
  }

  return {
    code: 'ARCH // OPEN SOURCE',
    title: 'Builder Karawang',
    tagline: 'Siap eksplorasi stack baru dan merilis karya open-source.',
    badgeClass:
      'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:text-emerald-300',
  };
}

export type UrlValidationResult =
  | { ok: true; value: string | null }
  | { ok: false; error: string };

const PRIVATE_HOST_PATTERN =
  /^(localhost|0\.0\.0\.0|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+|\[?::1\]?)$/i;

function parseSafePublicUrl(rawInput: string): URL | null {
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(rawInput) ? rawInput : `https://${rawInput}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || !host.includes('.') || host.endsWith('.local') || PRIVATE_HOST_PATTERN.test(host)) {
    return null;
  }
  return parsed;
}

/**
 * Validates and normalizes a member portfolio/website URL without performing network fetches.
 */
export function cleanPortfolioUrl(raw: unknown): UrlValidationResult {
  if (typeof raw !== 'string') return { ok: true, value: null };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: null };
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:/i.test(trimmed)) {
    return { ok: false, error: 'URL portfolio harus menggunakan https:// atau http://' };
  }
  const parsed = parseSafePublicUrl(trimmed);
  if (!parsed) {
    return {
      ok: false,
      error: 'Format URL portfolio tidak valid (contoh: https://domainkamu.dev).',
    };
  }
  const finalUrl = parsed.toString();
  if (finalUrl.length > 200) {
    return { ok: false, error: 'URL portfolio maksimal 200 karakter.' };
  }
  return { ok: true, value: finalUrl };
}

/**
 * Validates and normalizes a LinkedIn profile/company URL or handle (`in/username`).
 */
export function cleanLinkedInUrl(raw: unknown): UrlValidationResult {
  if (typeof raw !== 'string') return { ok: true, value: null };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: null };

  if (!trimmed.includes('.') && !/^[a-z]+:\/\//i.test(trimmed)) {
    const cleanPath = trimmed.replace(/^\/+|\/+$/g, '');
    const slug = cleanPath.startsWith('in/') || cleanPath.startsWith('company/')
      ? cleanPath
      : `in/${cleanPath.replace(/^@/, '')}`;
    if (!/^(in|company)\/[a-zA-Z0-9-_%]{2,80}$/.test(slug)) {
      return {
        ok: false,
        error: 'Username atau URL LinkedIn tidak valid (contoh: https://linkedin.com/in/nama).',
      };
    }
    return { ok: true, value: `https://www.linkedin.com/${slug}` };
  }

  const parsed = parseSafePublicUrl(trimmed);
  if (!parsed) {
    return { ok: false, error: 'URL LinkedIn tidak valid.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (host !== 'linkedin.com' && !host.endsWith('.linkedin.com')) {
    return { ok: false, error: 'URL LinkedIn harus berasal dari domain linkedin.com.' };
  }
  return { ok: true, value: parsed.toString().slice(0, 200) };
}

/**
 * Validates and normalizes X/Twitter or Instagram handles (`@user`) or full profile URLs.
 */
export function cleanSocialHandleUrl(
  raw: unknown,
  platform: 'x' | 'instagram'
): UrlValidationResult {
  if (typeof raw !== 'string') return { ok: true, value: null };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: null };

  const label = platform === 'x' ? 'X / Twitter' : 'Instagram';
  const baseHost = platform === 'x' ? 'x.com' : 'instagram.com';

  if (!trimmed.includes('/') && !trimmed.includes('://')) {
    const handle = trimmed.replace(/^@+/, '');
    const valid =
      platform === 'x'
        ? /^[a-zA-Z0-9_]{1,30}$/.test(handle)
        : /^[a-zA-Z0-9._]{1,40}$/.test(handle);
    if (!valid) {
      return { ok: false, error: `Username ${label} tidak valid (contoh: @username).` };
    }
    return { ok: true, value: `https://${baseHost}/${handle}` };
  }

  const parsed = parseSafePublicUrl(trimmed);
  if (!parsed) {
    return { ok: false, error: `URL ${label} tidak valid.` };
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const allowed =
    platform === 'x'
      ? host === 'x.com' || host === 'twitter.com'
      : host === 'instagram.com';
  if (!allowed) {
    return { ok: false, error: `URL ${label} harus menggunakan domain ${baseHost}.` };
  }
  return { ok: true, value: parsed.toString().slice(0, 200) };
}

export function formatUrlHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return 'Portfolio';
  }
}

export function extractSocialHandleLabel(rawUrl: string, fallback: string): string {
  try {
    const seg = new URL(rawUrl).pathname.split('/').filter(Boolean)[0];
    return seg ? `@${seg.replace(/^@/, '')}` : fallback;
  } catch {
    return fallback;
  }
}

export type CommunityRoleBadgeId = 'founder' | 'core_team' | 'speaker' | 'maintainer';

export interface CommunityRoleBadgeMeta {
  id: CommunityRoleBadgeId;
  label: string;
  shortLabel: string;
  description: string;
  tone: 'gold' | 'emerald' | 'violet' | 'sky';
}

export const COMMUNITY_ROLE_BADGES: readonly CommunityRoleBadgeMeta[] = [
  {
    id: 'founder',
    label: 'Founder',
    shortLabel: 'FOUNDER',
    description: 'Penggagas & inisiator komunitas developer KarawangDev.',
    tone: 'gold',
  },
  {
    id: 'core_team',
    label: 'Core Team',
    shortLabel: 'CORE TEAM',
    description: 'Pengurus inti yang menjaga ekosistem, showcase, dan agenda komunitas.',
    tone: 'emerald',
  },
  {
    id: 'speaker',
    label: 'Speaker',
    shortLabel: 'SPEAKER',
    description: 'Pemateri atau host pada agenda meetup & sharing session KarawangDev.',
    tone: 'violet',
  },
  {
    id: 'maintainer',
    label: 'OSS Maintainer',
    shortLabel: 'MAINTAINER',
    description: 'Maintainer repository open-source ekosistem KarawangDev.',
    tone: 'sky',
  },
] as const;

const VALID_ROLE_BADGE_IDS = new Set<string>(COMMUNITY_ROLE_BADGES.map((b) => b.id));

export function parseCommunityBadges(raw: string | null | undefined): CommunityRoleBadgeId[] {
  if (!raw) return [];
  const unique: CommunityRoleBadgeId[] = [];
  for (const part of raw.split(',')) {
    const clean = part.trim().toLowerCase();
    if (VALID_ROLE_BADGE_IDS.has(clean) && !unique.includes(clean as CommunityRoleBadgeId)) {
      unique.push(clean as CommunityRoleBadgeId);
    }
  }
  return unique;
}

export interface MemberRoleBadge {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  tone: 'gold' | 'amber' | 'emerald' | 'sky' | 'violet';
  source: 'manual' | 'auto';
}

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'locked';
export type AchievementIconKey =
  | 'shipper'
  | 'crowd'
  | 'landing'
  | 'craft'
  | 'meetup'
  | 'connector'
  | 'supporter'
  | 'podium';

export interface MemberAchievement {
  id: string;
  title: string;
  label: string;
  description: string;
  tone: 'amber' | 'emerald' | 'sky' | 'violet';
  tier: AchievementTier;
  tierLabel: string;
  icon: AchievementIconKey;
  current: number;
  target: number;
  nextTarget: number | null;
  unit: string;
  statText: string;
  hint: string;
  bronzeTarget: number;
  silverTarget: number;
  goldTarget: number;
}

export interface MemberBadgeCatalogInput {
  memberId: number;
  isAdmin?: number | boolean;
  communityBadgesRaw?: string | null;
  hasCompleteProfile?: boolean;
  hasAffiliation?: boolean;
  projects: Array<{
    rank?: number;
    upvotes?: number;
    topic?: string;
    category?: string;
    tech_stack?: string | null;
    landing_slug?: string | null;
  }>;
  attendedCount: number;
  upvotesGiven?: number;
  referralCount?: number;
  builderRank?: number | null;
}

export interface MemberBadgeCatalog {
  roleBadges: MemberRoleBadge[];
  achievements: MemberAchievement[];
  unlockedAchievements: MemberAchievement[];
  lockedAchievements: MemberAchievement[];
}

function buildHigherBetterAchievement(cfg: {
  id: string;
  title: string;
  description: string;
  icon: AchievementIconKey;
  tone: 'amber' | 'emerald' | 'sky' | 'violet';
  current: number;
  unit: string;
  bronze: number;
  silver: number;
  gold: number;
}): MemberAchievement {
  let tier: AchievementTier = 'locked';
  let nextTarget: number | null = cfg.bronze;
  let target = cfg.bronze;

  if (cfg.current >= cfg.gold) {
    tier = 'gold';
    target = cfg.gold;
    nextTarget = null;
  } else if (cfg.current >= cfg.silver) {
    tier = 'silver';
    target = cfg.silver;
    nextTarget = cfg.gold;
  } else if (cfg.current >= cfg.bronze) {
    tier = 'bronze';
    target = cfg.bronze;
    nextTarget = cfg.silver;
  }

  const tierLabel =
    tier === 'gold'
      ? 'Gold'
      : tier === 'silver'
        ? 'Silver'
        : tier === 'bronze'
          ? 'Bronze'
          : 'Locked';

  const hint =
    nextTarget === null
      ? `Tier tertinggi tercapai (${cfg.current} ${cfg.unit})`
      : tier === 'locked'
        ? `Butuh ${nextTarget} ${cfg.unit} untuk Bronze`
        : `${cfg.current}/${nextTarget} ${cfg.unit} menuju ${tier === 'bronze' ? 'Silver' : 'Gold'}`;

  return {
    id: cfg.id,
    title: cfg.title,
    label: tier === 'locked' ? cfg.title : `${cfg.title} · ${tierLabel}`,
    description: cfg.description,
    tone: cfg.tone,
    tier,
    tierLabel,
    icon: cfg.icon,
    current: cfg.current,
    target,
    nextTarget,
    unit: cfg.unit,
    statText: `${cfg.current} ${cfg.unit}`,
    hint,
    bronzeTarget: cfg.bronze,
    silverTarget: cfg.silver,
    goldTarget: cfg.gold,
  };
}

export function computeMemberBadgeCatalog(
  input: MemberBadgeCatalogInput
): MemberBadgeCatalog {
  const grantedIds = parseCommunityBadges(input.communityBadgesRaw);
  const roleBadges: MemberRoleBadge[] = [];
  const seenRole = new Set<string>();

  const pushRole = (badge: MemberRoleBadge) => {
    if (seenRole.has(badge.id)) return;
    seenRole.add(badge.id);
    roleBadges.push(badge);
  };

  for (const id of grantedIds) {
    const meta = COMMUNITY_ROLE_BADGES.find((b) => b.id === id);
    if (meta) {
      pushRole({
        id: meta.id,
        label: meta.label,
        shortLabel: meta.shortLabel,
        description: meta.description,
        tone: meta.tone,
        source: 'manual',
      });
    }
  }

  if (input.isAdmin === true || Number(input.isAdmin ?? 0) === 1) {
    const coreMeta = COMMUNITY_ROLE_BADGES.find((b) => b.id === 'core_team')!;
    pushRole({
      id: coreMeta.id,
      label: coreMeta.label,
      shortLabel: coreMeta.shortLabel,
      description: coreMeta.description,
      tone: coreMeta.tone,
      source: 'auto',
    });
  }

  if (input.projects.some((p) => p.category === 'official')) {
    const maintMeta = COMMUNITY_ROLE_BADGES.find((b) => b.id === 'maintainer')!;
    pushRole({
      id: maintMeta.id,
      label: maintMeta.label,
      shortLabel: maintMeta.shortLabel,
      description: maintMeta.description,
      tone: maintMeta.tone,
      source: 'auto',
    });
  }

  if (input.memberId > 0 && input.memberId <= 20) {
    pushRole({
      id: 'genesis',
      label: 'Genesis #001–020',
      shortLabel: 'GENESIS',
      description: '20 builder gelombang awal KarawangDev.',
      tone: 'amber',
      source: 'auto',
    });
  }

  if (input.hasCompleteProfile && input.hasAffiliation) {
    pushRole({
      id: 'verified-local',
      label: 'Verified Local',
      shortLabel: 'VERIFIED',
      description: 'Identitas builder lokal Karawang terverifikasi lengkap.',
      tone: 'emerald',
      source: 'auto',
    });
  }

  const totalProjects = input.projects.length;
  const totalUpvotes = input.projects.reduce((sum, p) => sum + Number(p.upvotes ?? 0), 0);
  const landingCount = input.projects.filter((p) => Boolean(p.landing_slug)).length;
  const distinctTopics = new Set(
    input.projects.map((p) => p.topic?.trim()).filter((t): t is string => Boolean(t && t !== 'other'))
  ).size;
  const effectiveTopics = distinctTopics > 0 ? distinctTopics : totalProjects > 0 ? 1 : 0;
  const attendedCount = Math.max(0, Math.floor(input.attendedCount || 0));
  const referralCount = Math.max(0, Math.floor(input.referralCount || 0));
  const upvotesGiven = Math.max(0, Math.floor(input.upvotesGiven || 0));
  const rank = input.builderRank && input.builderRank > 0 ? input.builderRank : null;

  let podiumTier: AchievementTier = 'locked';
  let podiumNext: number | null = 10;
  if (rank !== null) {
    if (rank === 1) {
      podiumTier = 'gold';
      podiumNext = null;
    } else if (rank <= 3) {
      podiumTier = 'silver';
      podiumNext = 1;
    } else if (rank <= 10) {
      podiumTier = 'bronze';
      podiumNext = 3;
    }
  }
  const podiumTierLabel =
    podiumTier === 'gold'
      ? 'Gold'
      : podiumTier === 'silver'
        ? 'Silver'
        : podiumTier === 'bronze'
          ? 'Bronze'
          : 'Locked';

  const podiumAchievement: MemberAchievement = {
    id: 'arena-podium',
    title: 'Arena Podium',
    label: podiumTier === 'locked' ? 'Arena Podium' : `Arena Podium · ${podiumTierLabel}`,
    description: 'Menembus papan atas Builder Leaderboard KarawangDev.',
    tone: 'amber',
    tier: podiumTier,
    tierLabel: podiumTierLabel,
    icon: 'podium',
    current: rank ?? 0,
    target: podiumTier === 'gold' ? 1 : podiumTier === 'silver' ? 3 : 10,
    nextTarget: podiumNext,
    unit: 'rank',
    statText: rank ? `Rank #${String(rank).padStart(2, '0')}` : 'Belum masuk rank',
    hint:
      podiumTier === 'gold'
        ? 'Peringkat #1 Builder KarawangDev!'
        : podiumTier === 'locked'
          ? 'Masuk Top 10 Leaderboard untuk Bronze'
          : `Saat ini #${rank} · menuju Top ${podiumNext}`,
    bronzeTarget: 10,
    silverTarget: 3,
    goldTarget: 1,
  };

  const achievements: MemberAchievement[] = [
    buildHigherBetterAchievement({
      id: 'shipper',
      title: 'Shipper',
      description: 'Merilis repository karya ke Showcase KarawangDev.',
      icon: 'shipper',
      tone: 'emerald',
      current: totalProjects,
      unit: 'repo',
      bronze: 1,
      silver: 3,
      gold: 5,
    }),
    buildHigherBetterAchievement({
      id: 'crowd-favorite',
      title: 'Crowd Favorite',
      description: 'Total upvote komunitas yang diterima karya Showcase-mu.',
      icon: 'crowd',
      tone: 'violet',
      current: totalUpvotes,
      unit: 'upvote',
      bronze: 5,
      silver: 15,
      gold: 30,
    }),
    buildHigherBetterAchievement({
      id: 'landing-studio',
      title: 'Landing Studio',
      description: 'Menerbitkan halaman microsite project /p/[slug].',
      icon: 'landing',
      tone: 'sky',
      current: landingCount,
      unit: 'page',
      bronze: 1,
      silver: 2,
      gold: 3,
    }),
    buildHigherBetterAchievement({
      id: 'multi-craft',
      title: 'Multi-Craft',
      description: 'Membangun project di berbagai kategori topik Showcase.',
      icon: 'craft',
      tone: 'sky',
      current: effectiveTopics,
      unit: 'topik',
      bronze: 2,
      silver: 3,
      gold: 4,
    }),
    buildHigherBetterAchievement({
      id: 'meetup-regular',
      title: 'Meetup Regular',
      description: 'Check-in hadir di agenda meetup & sharing session KarawangDev.',
      icon: 'meetup',
      tone: 'emerald',
      current: attendedCount,
      unit: 'meetup',
      bronze: 1,
      silver: 3,
      gold: 5,
    }),
    buildHigherBetterAchievement({
      id: 'connector',
      title: 'Connector',
      description: 'Mengajak developer lain bergabung lewat link referral.',
      icon: 'connector',
      tone: 'amber',
      current: referralCount,
      unit: 'invite',
      bronze: 1,
      silver: 3,
      gold: 5,
    }),
    buildHigherBetterAchievement({
      id: 'supporter',
      title: 'Supporter',
      description: 'Memberi upvote dukungan ke karya sesama builder Karawang.',
      icon: 'supporter',
      tone: 'violet',
      current: upvotesGiven,
      unit: 'vote',
      bronze: 5,
      silver: 15,
      gold: 30,
    }),
    podiumAchievement,
  ];

  const tierWeight: Record<AchievementTier, number> = {
    gold: 3,
    silver: 2,
    bronze: 1,
    locked: 0,
  };

  const unlockedAchievements = achievements
    .filter((a) => a.tier !== 'locked')
    .sort((a, b) => tierWeight[b.tier] - tierWeight[a.tier]);
  const lockedAchievements = achievements.filter((a) => a.tier === 'locked');

  return {
    roleBadges,
    achievements,
    unlockedAchievements,
    lockedAchievements,
  };
}

export function computeMemberAchievements(
  input: MemberBadgeCatalogInput
): MemberAchievement[] {
  return computeMemberBadgeCatalog(input).unlockedAchievements;
}
