import type { MemberProfile, RankedProjectItem } from './db';
import {
  getBuilderLeaderboard,
  getMemberAttendedEvents,
  getMemberByUsername,
  getProjectsByAuthor,
  getRankedMemberProjects,
} from './db';
import {
  computeMemberBadgeCatalog,
  formatJoinDate,
  formatMemberCode,
  formatMemberNumber,
  getMemberTier,
  parseSkills,
  type AchievementIconKey,
  type AchievementTier,
  type MemberAchievement,
  type MemberBadgeCatalog,
  type MemberRoleBadge,
} from './member';
import { getShowcaseMomentum } from './showcase';

export type BadgeTheme = 'dark' | 'light';

interface BadgePalette {
  bg: string;
  bgInner: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentSoft: string;
  tierBg: string;
  tierText: string;
  pillBg: string;
  leftBg: string;
  leftText: string;
}

const DARK_PALETTE: BadgePalette = {
  bg: '#09090d',
  bgInner: '#101218',
  border: '#1f2937',
  text: '#f4f4f5',
  muted: '#a1a1aa',
  accent: '#34d399',
  accentSoft: '#064e3b',
  tierBg: '#064e3b',
  tierText: '#6ee7b7',
  pillBg: '#18181b',
  leftBg: '#09090d',
  leftText: '#e4e4e7',
};

const LIGHT_PALETTE: BadgePalette = {
  bg: '#f5f6f4',
  bgInner: '#ffffff',
  border: '#d4d4d8',
  text: '#09090b',
  muted: '#52525b',
  accent: '#059669',
  accentSoft: '#d1fae5',
  tierBg: '#d1fae5',
  tierText: '#065f46',
  pillBg: '#f4f4f5',
  leftBg: '#18181b',
  leftText: '#f4f4f5',
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function clampText(value: string, maxLen: number): string {
  const clean = value.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(1, maxLen - 1)).trimEnd()}...`;
}

function getPalette(theme: BadgeTheme): BadgePalette {
  return theme === 'light' ? LIGHT_PALETTE : DARK_PALETTE;
}

export function renderTagBadgeSvg(member: MemberProfile, theme: BadgeTheme = 'dark'): string {
  const p = getPalette(theme);
  const tier = getMemberTier(member.id);
  const code = formatMemberCode(member.id);

  const leftLabel = 'KARAWANGDEV';
  const rightLabel = `${code} · ${tier.shortLabel}`;

  const leftW = 114;
  const rightW = Math.max(120, Math.round(rightLabel.length * 7.1 + 26));
  const totalW = leftW + rightW;
  const h = 28;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${h}" viewBox="0 0 ${totalW} ${h}" role="img" aria-label="${escapeXml(leftLabel)}: ${escapeXml(rightLabel)}">
  <title>${escapeXml(leftLabel)} — ${escapeXml(rightLabel)}</title>
  <clipPath id="r"><rect width="${totalW}" height="${h}" rx="6"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftW}" height="${h}" fill="${p.leftBg}"/>
    <rect x="${leftW}" width="${rightW}" height="${h}" fill="${p.tierBg}"/>
    <rect width="${totalW}" height="${h}" fill="none" stroke="${p.border}" stroke-width="1"/>
  </g>
  <g transform="translate(10, 7.5)" fill="none" stroke="${p.accent}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 2.5L1 6.5l3.5 4M11.5 2.5L15 6.5l-3.5 4M9 1.5l-2 10"/>
  </g>
  <text x="31" y="18" fill="${p.leftText}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="10.5" font-weight="700" letter-spacing="0.6">${escapeXml(leftLabel)}</text>
  <text x="${leftW + rightW / 2}" y="18" text-anchor="middle" fill="${p.tierText}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="10.5" font-weight="700" letter-spacing="0.5">${escapeXml(rightLabel)}</text>
</svg>`;
}

export function renderBuiltBadgeSvg(member: MemberProfile, theme: BadgeTheme = 'dark'): string {
  const p = getPalette(theme);
  const num = formatMemberNumber(member.id);
  const leftLabel = 'BUILT IN KARAWANG';
  const rightLabel = `BY ${num} @${clampText(member.username, 20)}`;

  const leftW = 148;
  const rightW = Math.max(118, Math.round(rightLabel.length * 7.0 + 24));
  const totalW = leftW + rightW;
  const h = 28;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${h}" viewBox="0 0 ${totalW} ${h}" role="img" aria-label="${escapeXml(leftLabel)} ${escapeXml(rightLabel)}">
  <title>${escapeXml(leftLabel)} · ${escapeXml(rightLabel)}</title>
  <clipPath id="r"><rect width="${totalW}" height="${h}" rx="6"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftW}" height="${h}" fill="${p.leftBg}"/>
    <rect x="${leftW}" width="${rightW}" height="${h}" fill="${p.bgInner}"/>
    <rect width="${totalW}" height="${h}" fill="none" stroke="${p.border}" stroke-width="1"/>
  </g>
  <circle cx="14" cy="14" r="3.5" fill="${p.accent}"/>
  <text x="24" y="18" fill="${p.leftText}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="10" font-weight="700" letter-spacing="0.6">${escapeXml(leftLabel)}</text>
  <text x="${leftW + rightW / 2}" y="18" text-anchor="middle" fill="${p.accent}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="10.5" font-weight="700">${escapeXml(rightLabel)}</text>
</svg>`;
}

export function renderCardBadgeSvg(
  member: MemberProfile,
  projectCount: number,
  theme: BadgeTheme = 'dark'
): string {
  const p = getPalette(theme);
  const tier = getMemberTier(member.id);
  const code = formatMemberCode(member.id);
  const displayName = clampText(member.name || member.username, 24);
  const handle = `@${clampText(member.username, 24)}`;
  const roleZone = clampText(
    `${member.role?.trim() || 'Developer'} · ${member.zone?.trim() || 'Karawang, ID'}`,
    44
  );
  const skills = parseSkills(member.skills).slice(0, 4);
  const bioLine = clampText(
    member.bio?.trim() || 'Kolektif developer & pegiat open-source di Karawang.',
    58
  );
  const joined = formatJoinDate(member.created_at);

  const w = 496;
  const h = 196;
  const tierW = Math.max(122, Math.round(tier.label.length * 6.4 + 20));
  const serialAccent = tier.key === 'genesis' ? '#f59e0b' : p.accent;

  let skillChipsSvg = '';
  if (skills.length > 0) {
    let cursorX = 24;
    for (const skill of skills) {
      const label = clampText(skill, 14);
      const chipW = Math.round(label.length * 6.3 + 16);
      if (cursorX + chipW > w - 24) break;
      skillChipsSvg += `<rect x="${cursorX}" y="128" width="${chipW}" height="20" rx="5" fill="${p.pillBg}" stroke="${p.border}" stroke-width="0.8"/>
      <text x="${cursorX + chipW / 2}" y="141.5" text-anchor="middle" fill="${p.muted}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="10">${escapeXml(label)}</text>`;
      cursorX += chipW + 6;
    }
  } else {
    skillChipsSvg = `<text x="24" y="142" fill="${p.muted}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif" font-size="12">${escapeXml(bioLine)}</text>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="KarawangDev Member Card ${escapeXml(handle)}">
  <title>${escapeXml(displayName)} (${escapeXml(code)}) — KarawangDev</title>
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="14" fill="${p.bg}" stroke="${p.border}"/>
  <path d="M 1 42 H ${w - 1}" stroke="${p.border}" stroke-width="0.8"/>
  <path d="M 1 162 H ${w - 1}" stroke="${p.border}" stroke-width="0.8"/>

  <!-- Top Telemetry Header -->
  <g transform="translate(24, 15)" fill="none" stroke="${p.accent}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 2L1 6l3.5 4M11.5 2L15 6l-3.5 4M9 1l-2 10"/>
  </g>
  <text x="46" y="25" fill="${p.text}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="11" font-weight="700" letter-spacing="1.2">KARAWANGDEV</text>

  <rect x="${w - 24 - tierW}" y="11" width="${tierW}" height="20" rx="10" fill="${p.tierBg}"/>
  <text x="${w - 24 - tierW / 2}" y="24.5" text-anchor="middle" fill="${p.tierText}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="9.5" font-weight="700" letter-spacing="0.6">${escapeXml(tier.label)}</text>

  <!-- Main Member Identity + Serial Code -->
  <text x="24" y="74" fill="${p.text}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif" font-size="21" font-weight="800" letter-spacing="-0.3">${escapeXml(displayName)}</text>
  <text x="24" y="94" fill="${p.accent}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="12.5" font-weight="600">${escapeXml(handle)}</text>
  <text x="24" y="114" fill="${p.muted}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="11">${escapeXml(roleZone)}</text>

  <rect x="${w - 152}" y="58" width="128" height="44" rx="8" fill="${p.bgInner}" stroke="${p.border}" stroke-width="1"/>
  <text x="${w - 88}" y="73" text-anchor="middle" fill="${p.muted}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="8.5" letter-spacing="1.1">MEMBER ID</text>
  <text x="${w - 88}" y="92" text-anchor="middle" fill="${serialAccent}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="13.5" font-weight="800" letter-spacing="0.5">${escapeXml(code)}</text>

  <!-- Skills / Bio Row -->
  ${skillChipsSvg}

  <!-- Bottom Coordinate Bar -->
  <text x="24" y="183" fill="${p.muted}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="10">-6.30°S 107.30°E // KARAWANG</text>
  <text x="${w - 24}" y="183" text-anchor="end" fill="${p.muted}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="10">${projectCount} PROJECT${projectCount === 1 ? '' : 'S'} · JOINED ${escapeXml(joined.toUpperCase())}</text>
</svg>`;
}

export async function loadMemberBadgeCatalog(
  db: D1Database,
  member: MemberProfile
): Promise<MemberBadgeCatalog> {
  const [allRankedProjects, builderLeaderboard, attendedEvents] = await Promise.all([
    getRankedMemberProjects(db, ''),
    getBuilderLeaderboard(db),
    getMemberAttendedEvents(db, member.id),
  ]);

  const memberProjects = allRankedProjects.filter(
    (p) => p.author_username?.toLowerCase() === member.username.toLowerCase()
  );
  const builderEntry =
    builderLeaderboard.find((b) => b.username.toLowerCase() === member.username.toLowerCase()) ??
    null;

  const hasCompleteProfile = Boolean(
    member.role?.trim() &&
      member.zone?.trim() &&
      member.skills?.trim() &&
      member.bio?.trim()
  );

  return computeMemberBadgeCatalog({
    memberId: member.id,
    isAdmin: member.is_admin,
    communityBadgesRaw: member.community_badges,
    hasCompleteProfile,
    hasAffiliation: Boolean(member.affiliation?.trim()),
    projects: memberProjects,
    attendedCount: attendedEvents.length,
    upvotesGiven: builderEntry?.upvotes_given ?? 0,
    referralCount: builderEntry?.referral_count ?? 0,
    builderRank: builderEntry?.builder_rank ?? null,
  });
}

function getTierPalette(tier: AchievementTier, theme: BadgeTheme) {
  if (tier === 'gold') {
    return theme === 'light'
      ? { stroke: '#d97706', badgeBg: '#fef3c7', badgeText: '#92400e', ringFill: '#fde68a', iconColor: '#b45309' }
      : { stroke: '#f59e0b', badgeBg: '#451a03', badgeText: '#fcd34d', ringFill: '#78350f', iconColor: '#fbbf24' };
  }
  if (tier === 'silver') {
    return theme === 'light'
      ? { stroke: '#64748b', badgeBg: '#e2e8f0', badgeText: '#334155', ringFill: '#f1f5f9', iconColor: '#475569' }
      : { stroke: '#94a3b8', badgeBg: '#1e293b', badgeText: '#e2e8f0', ringFill: '#334155', iconColor: '#e2e8f0' };
  }
  return theme === 'light'
    ? { stroke: '#b45309', badgeBg: '#ffedd5', badgeText: '#9a3412', ringFill: '#fed7aa', iconColor: '#c2410c' }
    : { stroke: '#d97706', badgeBg: '#431407', badgeText: '#fdba74', ringFill: '#7c2d12', iconColor: '#fb923c' };
}

function getRoleColors(tone: MemberRoleBadge['tone'], theme: BadgeTheme) {
  if (tone === 'gold' || tone === 'amber') {
    return theme === 'light'
      ? { bg: '#fef3c7', stroke: '#f59e0b', text: '#92400e' }
      : { bg: '#451a03', stroke: '#f59e0b', text: '#fcd34d' };
  }
  if (tone === 'violet') {
    return theme === 'light'
      ? { bg: '#ede9fe', stroke: '#8b5cf6', text: '#5b21b6' }
      : { bg: '#2e1065', stroke: '#a78bfa', text: '#ddd6fe' };
  }
  if (tone === 'sky') {
    return theme === 'light'
      ? { bg: '#e0f2fe', stroke: '#0ea5e9', text: '#075985' }
      : { bg: '#082f49', stroke: '#38bdf8', text: '#bae6fd' };
  }
  return theme === 'light'
    ? { bg: '#d1fae5', stroke: '#10b981', text: '#065f46' }
    : { bg: '#064e3b', stroke: '#34d399', text: '#6ee7b7' };
}

function renderMedalIconPath(icon: AchievementIconKey): string {
  switch (icon) {
    case 'shipper':
      return '<path d="M12 3l7 4v10l-7 4-7-4V7l7-4z"/><path d="M12 12l7-4M12 12v9M12 12L5 8"/>';
    case 'crowd':
      return '<path d="M12 3l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9L12 3z"/>';
    case 'landing':
      return '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 14h8"/>';
    case 'craft':
      return '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>';
    case 'meetup':
      return '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M9 15l2 2 4-4"/>';
    case 'connector':
      return '<circle cx="9" cy="8" r="3"/><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5"/><path d="M17 8v6M14 11h6"/>';
    case 'supporter':
      return '<path d="M12 20s-7-4.4-7-9.5A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7 3.5C19 15.6 12 20 12 20z"/>';
    case 'podium':
      return '<path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M12 14v5M8 19h8M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>';
  }
}

export function renderAchievementsBadgeSvg(
  member: MemberProfile,
  catalog: MemberBadgeCatalog,
  theme: BadgeTheme = 'dark',
  limit: number = 8
): string {
  const p = getPalette(theme);
  const code = formatMemberCode(member.id);
  const handle = `@${clampText(member.username, 20)}`;
  const roles = catalog.roleBadges.slice(0, 5);
  const items = catalog.unlockedAchievements.slice(0, Math.max(1, Math.min(8, limit)));

  const w = 496;
  const headerH = 42;
  const roleRowH = roles.length > 0 ? 34 : 0;
  const padX = 18;
  const gap = 10;
  const cols = 4;
  const cardW = Math.floor((w - padX * 2 - gap * (cols - 1)) / cols); // 107px
  const cardH = 98;
  const rows = items.length > 0 ? Math.ceil(items.length / cols) : 1;
  const gridH = items.length > 0 ? rows * cardH + (rows - 1) * gap + 24 : 84;
  const footerH = 28;
  const h = headerH + roleRowH + gridH + footerH;

  let rolePillsSvg = '';
  if (roles.length > 0) {
    let cursorX = padX;
    const roleY = headerH + 8;
    for (const role of roles) {
      const rc = getRoleColors(role.tone, theme);
      const pillW = Math.max(64, Math.round(role.shortLabel.length * 6.5 + 18));
      if (cursorX + pillW > w - padX) break;
      rolePillsSvg += `<rect x="${cursorX}" y="${roleY}" width="${pillW}" height="20" rx="10" fill="${rc.bg}" stroke="${rc.stroke}" stroke-width="0.9"/>
      <text x="${cursorX + pillW / 2}" y="${roleY + 13.5}" text-anchor="middle" fill="${rc.text}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="9.5" font-weight="700" letter-spacing="0.5">${escapeXml(role.shortLabel)}</text>`;
      cursorX += pillW + 6;
    }
  }

  let cardsSvg = '';
  const gridStartY = headerH + roleRowH + 12;

  if (items.length === 0) {
    cardsSvg = `<rect x="${padX}" y="${gridStartY}" width="${w - padX * 2}" height="58" rx="10" fill="${p.bgInner}" stroke="${p.border}" stroke-dasharray="4 3"/>
    <text x="${w / 2}" y="${gridStartY + 26}" text-anchor="middle" fill="${p.text}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="11.5" font-weight="700">READY TO UNLOCK ACHIEVEMENTS</text>
    <text x="${w / 2}" y="${gridStartY + 43}" text-anchor="middle" fill="${p.muted}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="9.5">Pamerkan repo di karawangdev.com/showcase untuk membuka badge pertama</text>`;
  } else {
    items.forEach((item: MemberAchievement, idx: number) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = padX + col * (cardW + gap);
      const y = gridStartY + row * (cardH + gap);
      const tp = getTierPalette(item.tier, theme);
      const iconPath = renderMedalIconPath(item.icon);

      cardsSvg += `<g transform="translate(${x}, ${y})">
        <rect width="${cardW}" height="${cardH}" rx="10" fill="${p.bgInner}" stroke="${tp.stroke}" stroke-width="1.1"/>
        <rect x="0.5" y="0.5" width="${cardW - 1}" height="4" rx="2" fill="${tp.stroke}"/>
        <circle cx="${cardW / 2}" cy="29" r="15" fill="${tp.ringFill}" stroke="${tp.stroke}" stroke-width="1.2"/>
        <g transform="translate(${cardW / 2 - 9}, 20) scale(0.75)" fill="none" stroke="${tp.iconColor}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${iconPath}</g>
        <text x="${cardW / 2}" y="58" text-anchor="middle" fill="${p.text}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif" font-size="10.5" font-weight="700">${escapeXml(clampText(item.title, 15))}</text>
        <rect x="${cardW / 2 - 25}" y="64" width="50" height="14" rx="7" fill="${tp.badgeBg}"/>
        <text x="${cardW / 2}" y="74" text-anchor="middle" fill="${tp.badgeText}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="8.5" font-weight="800" letter-spacing="0.5">${escapeXml(item.tierLabel.toUpperCase())}</text>
        <text x="${cardW / 2}" y="90" text-anchor="middle" fill="${p.muted}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="8.5">${escapeXml(clampText(item.statText.toUpperCase(), 15))}</text>
      </g>`;
    });
  }

  const summaryText = `${handle} · ${catalog.unlockedAchievements.length}/${catalog.achievements.length} BADGES`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="KarawangDev Achievements ${escapeXml(handle)}">
  <title>KarawangDev Badges — ${escapeXml(member.name || member.username)} (${escapeXml(code)})</title>
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="14" fill="${p.bg}" stroke="${p.border}"/>
  <path d="M 1 ${headerH} H ${w - 1}" stroke="${p.border}" stroke-width="0.8"/>
  <path d="M 1 ${h - footerH} H ${w - 1}" stroke="${p.border}" stroke-width="0.8"/>

  <g transform="translate(18, 15)" fill="none" stroke="${p.accent}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 2L1 6l3.5 4M11.5 2L15 6l-3.5 4M9 1l-2 10"/>
  </g>
  <text x="40" y="25" fill="${p.text}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="10.5" font-weight="700" letter-spacing="1">KARAWANGDEV // BADGES</text>
  <text x="${w - 18}" y="25" text-anchor="end" fill="${p.accent}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="10" font-weight="700">${escapeXml(summaryText)}</text>

  ${rolePillsSvg}
  ${cardsSvg}

  <text x="18" y="${h - 10}" fill="${p.muted}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="9.5">-6.30°S 107.30°E // KARAWANGDEV.COM</text>
  <text x="${w - 18}" y="${h - 10}" text-anchor="end" fill="${p.muted}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="9.5">${escapeXml(code)}</text>
</svg>`;
}

export async function handleBadgeRequest(
  db: D1Database | undefined,
  username: string | undefined,
  url: URL,
  variant: 'tag' | 'built' | 'card' | 'achievements'
): Promise<Response> {
  if (!db || !username) {
    return new Response('Member not found', { status: 404 });
  }

  const member = await getMemberByUsername(db, username);
  if (!member) {
    return new Response('Member not found', { status: 404 });
  }

  const theme: BadgeTheme = url.searchParams.get('theme') === 'light' ? 'light' : 'dark';
  let svg = '';
  if (variant === 'tag') {
    svg = renderTagBadgeSvg(member, theme);
  } else if (variant === 'built') {
    svg = renderBuiltBadgeSvg(member, theme);
  } else if (variant === 'achievements') {
    const rawLimit = Number(url.searchParams.get('limit') || 8);
    const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(8, Math.floor(rawLimit))) : 8;
    const catalog = await loadMemberBadgeCatalog(db, member);
    svg = renderAchievementsBadgeSvg(member, catalog, theme, limit);
  } else {
    const projectCount = (await getProjectsByAuthor(db, member.username)).length;
    svg = renderCardBadgeSvg(member, projectCount, theme);
  }

  return new Response(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=180',
    },
  });
}

export function renderProjectRankBadgeSvg(
  project: RankedProjectItem,
  theme: BadgeTheme = 'dark',
  variant: 'pill' | 'card' = 'pill'
): string {
  const p = getPalette(theme);
  const momentum = getShowcaseMomentum(project.rank, project.upvotes);
  const rankStr = `#${String(project.rank).padStart(2, '0')}`;
  const isTop1 = project.rank === 1 && project.upvotes > 0;
  const rankAccent = isTop1 ? '#f59e0b' : p.accent;

  if (variant === 'card') {
    const w = 440;
    const h = 132;
    const repoName = clampText(project.name, 26);
    const authorHandle = project.author_username ? `@${clampText(project.author_username, 20)}` : '@karawangdev';
    const tierW = Math.max(92, Math.round(momentum.label.length * 6.8 + 18));

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="KarawangDev Showcase ${escapeXml(repoName)} Rank ${escapeXml(rankStr)}">
  <title>${escapeXml(repoName)} — KarawangDev Showcase Rank ${escapeXml(rankStr)} (${project.upvotes} upvotes)</title>
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="12" fill="${p.bg}" stroke="${p.border}"/>
  <path d="M 1 36 H ${w - 1}" stroke="${p.border}" stroke-width="0.8"/>

  <!-- Top Bar -->
  <g transform="translate(18, 12)" fill="none" stroke="${p.accent}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 2L1 6l3.5 4M11.5 2L15 6l-3.5 4M9 1l-2 10"/>
  </g>
  <text x="39" y="22" fill="${p.text}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="10.5" font-weight="700" letter-spacing="1">KARAWANGDEV SHOWCASE</text>

  <rect x="${w - 18 - tierW}" y="9" width="${tierW}" height="18" rx="9" fill="${isTop1 && theme === 'dark' ? '#451a03' : p.tierBg}"/>
  <text x="${w - 18 - tierW / 2}" y="21" text-anchor="middle" fill="${isTop1 ? rankAccent : p.tierText}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="9" font-weight="700" letter-spacing="0.6">${escapeXml(momentum.label)}</text>

  <!-- Repo Info & Live Rank Box -->
  <text x="18" y="68" fill="${p.text}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="17" font-weight="800">${escapeXml(repoName)}</text>
  <text x="18" y="88" fill="${p.accent}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="11.5" font-weight="600">${escapeXml(authorHandle)}</text>
  <text x="18" y="114" fill="${p.muted}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="9.5">REALTIME COMMUNITY RANK // karawangdev.com/showcase</text>

  <rect x="${w - 134}" y="49" width="116" height="50" rx="8" fill="${p.bgInner}" stroke="${isTop1 ? rankAccent : p.border}" stroke-width="1"/>
  <text x="${w - 76}" y="68" text-anchor="middle" fill="${rankAccent}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="15" font-weight="800">RANK ${escapeXml(rankStr)}</text>
  <text x="${w - 76}" y="88" text-anchor="middle" fill="${p.text}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="11" font-weight="700">▲ ${project.upvotes} UPVOTE${project.upvotes === 1 ? '' : 'S'}</text>
</svg>`;
  }

  const leftLabel = 'KARAWANGDEV SHOWCASE';
  const rightLabel = `RANK ${rankStr} · ▲ ${project.upvotes} · ${momentum.label}`;
  const leftW = 166;
  const rightW = Math.max(176, Math.round(rightLabel.length * 6.8 + 24));
  const totalW = leftW + rightW;
  const h = 28;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${h}" viewBox="0 0 ${totalW} ${h}" role="img" aria-label="${escapeXml(leftLabel)}: ${escapeXml(rightLabel)}">
  <title>${escapeXml(project.name)} — ${escapeXml(rightLabel)}</title>
  <clipPath id="r"><rect width="${totalW}" height="${h}" rx="6"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftW}" height="${h}" fill="${p.leftBg}"/>
    <rect x="${leftW}" width="${rightW}" height="${h}" fill="${isTop1 && theme === 'dark' ? '#451a03' : p.tierBg}"/>
    <rect width="${totalW}" height="${h}" fill="none" stroke="${p.border}" stroke-width="1"/>
  </g>
  <g transform="translate(10, 7.5)" fill="none" stroke="${p.accent}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 2.5L1 6.5l3.5 4M11.5 2.5L15 6.5l-3.5 4M9 1.5l-2 10"/>
  </g>
  <text x="31" y="18" fill="${p.leftText}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="10" font-weight="700" letter-spacing="0.5">${escapeXml(leftLabel)}</text>
  <text x="${leftW + rightW / 2}" y="18" text-anchor="middle" fill="${isTop1 ? rankAccent : p.tierText}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="10.5" font-weight="700" letter-spacing="0.4">${escapeXml(rightLabel)}</text>
</svg>`;
}

export async function handleProjectBadgeRequest(
  db: D1Database | undefined,
  slugOrId: string | undefined,
  url: URL
): Promise<Response> {
  if (!db || !slugOrId) {
    return new Response('Project not found', { status: 404 });
  }

  const rankedProjects = await getRankedMemberProjects(db, '');
  const cleanKey = slugOrId.trim();
  const project = rankedProjects.find((p) => p.slug === cleanKey || String(p.id) === cleanKey);

  if (!project) {
    return new Response('Project not found', { status: 404 });
  }

  const theme: BadgeTheme = url.searchParams.get('theme') === 'light' ? 'light' : 'dark';
  const variant = url.searchParams.get('variant') === 'card' ? 'card' : 'pill';
  const svg = renderProjectRankBadgeSvg(project, theme, variant);

  return new Response(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=45, stale-while-revalidate=30',
    },
  });
}
