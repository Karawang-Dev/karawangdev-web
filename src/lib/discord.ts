import { SITE_ORIGIN as SITE_URL } from './site';
import { getShowcaseTopicMeta } from './showcase';
import {
  getBuilderLeaderboard,
  getEvents,
  getMemberCount,
  getQueuedWebReleases,
  getRankedMemberProjects,
  getWebReleaseById,
  markWebReleasesPublished,
  parseReleaseHighlights,
  type WebReleaseItem,
} from './db';

const COLOR_EMERALD = 0x10b981;
const COLOR_INDIGO = 0x5865f2;
const COLOR_AMBER = 0xf59e0b;

interface DiscordEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

interface DiscordWebhookBody {
  username?: string;
  avatar_url?: string;
  content?: string;
  embeds?: Array<{
    title?: string;
    description?: string;
    url?: string;
    color?: number;
    fields?: DiscordEmbedField[];
    footer?: { text: string };
    timestamp?: string;
    thumbnail?: { url: string };
  }>;
}

export async function postDiscordWebhook(
  webhookUrl: string | undefined,
  body: DiscordWebhookBody
): Promise<{ ok: boolean; error?: string }> {
  const url = webhookUrl?.trim();
  if (!url || !/^https:\/\/discord\.com\/api\/webhooks\//i.test(url)) {
    return { ok: false, error: 'Webhook URL belum dikonfigurasi.' };
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'KarawangDev Bot',
        avatar_url: `${SITE_URL}/logo-square.png`,
        ...body,
      }),
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      return { ok: false, error: `Discord HTTP ${res.status}: ${txt.slice(0, 120)}` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error saat kirim webhook',
    };
  }
}

export async function notifyDiscordNewMember(
  env: Env,
  input: {
    memberId: number;
    username: string;
    name: string | null;
    avatarUrl: string | null;
    bio: string | null;
    invitedByUsername?: string | null;
  }
): Promise<void> {
  const profileUrl = `${SITE_URL}/u/${encodeURIComponent(input.username)}`;
  const passNumber = `KD-${String(input.memberId).padStart(3, '0')}`;
  await postDiscordWebhook(env.DISCORD_WEBHOOK_INTRODUCE, {
    content: input.invitedByUsername
      ? `👋 Selamat datang **${input.name || '@' + input.username}** di KarawangDev (diundang oleh **@${input.invitedByUsername}**)! Yuk sapa dan kenalan di sini!`
      : `👋 Selamat datang **${input.name || '@' + input.username}** di KarawangDev! Yuk sapa dan kenalan di sini!`,
    embeds: [
      {
        title: `${input.name || input.username} (@${input.username}) · ${passNumber}`,
        url: profileUrl,
        description:
          input.bio ||
          'Member baru saja klaim Developer Pass resmi KarawangDev. Jangan lupa kenalan: zona Karawang, stack utama, dan hal yang lagi dikerjain!',
        color: COLOR_EMERALD,
        thumbnail: input.avatarUrl ? { url: input.avatarUrl } : undefined,
        fields: [
          {
            name: 'Developer Pass',
            value: `[Lihat Profil /u/${input.username} ↗](${profileUrl})`,
            inline: true,
          },
          {
            name: 'GitHub',
            value: `[github.com/${input.username} ↗](https://github.com/${encodeURIComponent(input.username)})`,
            inline: true,
          },
          ...(input.invitedByUsername
            ? [
                {
                  name: 'Diundang Oleh',
                  value: `[@${input.invitedByUsername} ↗](${SITE_URL}/u/${encodeURIComponent(input.invitedByUsername)})`,
                  inline: true,
                },
              ]
            : []),
        ],
        footer: { text: 'KarawangDev Member Onboarding' },
        timestamp: new Date().toISOString(),
      },
    ],
  });
}

export async function notifyDiscordNewProject(
  env: Env,
  input: {
    name: string;
    description: string;
    repoUrl: string;
    techStack: string | null;
    topic?: string | null;
    authorUsername: string;
    authorAvatar: string | null;
  }
): Promise<void> {
  const topicMeta = getShowcaseTopicMeta(input.topic);
  await postDiscordWebhook(env.DISCORD_WEBHOOK_SHOWCASE, {
    content: `🚀 Project baru masuk ke Showcase KarawangDev oleh **@${input.authorUsername}**!`,
    embeds: [
      {
        title: input.name,
        url: `${SITE_URL}/showcase?cat=${encodeURIComponent(topicMeta.id)}`,
        description: input.description.slice(0, 350),
        color: COLOR_EMERALD,
        thumbnail: input.authorAvatar ? { url: input.authorAvatar } : undefined,
        fields: [
          {
            name: 'Builder',
            value: `[@${input.authorUsername}](${SITE_URL}/u/${encodeURIComponent(input.authorUsername)})`,
            inline: true,
          },
          {
            name: 'Kategori',
            value: topicMeta.label,
            inline: true,
          },
          {
            name: 'Tech Stack',
            value: input.techStack || 'Open Source',
            inline: true,
          },
          {
            name: 'Repository',
            value: `[Lihat di GitHub ↗](${input.repoUrl}) · [Beri Upvote ↗](${SITE_URL}/showcase?cat=${encodeURIComponent(topicMeta.id)})`,
            inline: false,
          },
        ],
        footer: { text: 'KarawangDev Showcase Radar' },
        timestamp: new Date().toISOString(),
      },
    ],
  });
}

export async function notifyDiscordEventPublished(
  env: Env,
  input: {
    title: string;
    slug: string;
    description: string;
    eventDate: string;
    location: string;
    venueAddress: string | null;
    eventFormat: string;
    quota: number | null;
    speakerName: string | null;
    partnerName?: string | null;
  }
): Promise<void> {
  const eventUrl = `${SITE_URL}/events/${encodeURIComponent(input.slug)}`;
  await postDiscordWebhook(env.DISCORD_WEBHOOK_ANNOUNCEMENTS, {
    content: `📅 **Agenda Meetup Baru KarawangDev!** Kuota tersedia — langsung amankan kursimu di website.`,
    embeds: [
      {
        title: input.title,
        url: eventUrl,
        description: input.description.slice(0, 350),
        color: COLOR_INDIGO,
        fields: [
          { name: 'Waktu', value: input.eventDate, inline: true },
          {
            name: 'Format',
            value: input.eventFormat.toUpperCase(),
            inline: true,
          },
          {
            name: 'Jatah Kuota',
            value: input.quota ? `${input.quota} kursi` : 'Bebas kuota',
            inline: true,
          },
          {
            name: 'Lokasi / Venue',
            value: input.venueAddress ? `${input.location}\n${input.venueAddress}` : input.location,
            inline: false,
          },
          ...(input.speakerName
            ? [{ name: 'Pemateri / Host', value: input.speakerName, inline: true }]
            : []),
          ...(input.partnerName
            ? [{ name: 'Co-Host Partner', value: input.partnerName, inline: true }]
            : []),
          {
            name: 'Reserve Kursi & Peta Lokasi',
            value: `[Buka Halaman Event & RSVP ↗](${eventUrl})`,
            inline: false,
          },
        ],
        footer: { text: 'KarawangDev Events' },
        timestamp: new Date().toISOString(),
      },
    ],
  });
}

export async function notifyDiscordEventRsvp(
  env: Env,
  input: {
    action: 'reserve' | 'cancel';
    assignedStatus?: 'confirmed' | 'waitlist';
    username: string;
    ticketCode?: string | null;
    note?: string | null;
    eventTitle: string;
    eventSlug: string;
    confirmedCount: number;
    quota: number | null;
    waitlistCount: number;
  }
): Promise<void> {
  const statusLabel =
    input.action === 'cancel'
      ? '❌ Membatalkan RSVP'
      : input.assignedStatus === 'waitlist'
        ? '⏳ Masuk Waitlist'
        : '🎟️ Reserve Kursi Confirmed';

  const quotaStr = input.quota
    ? `${input.confirmedCount} / ${input.quota} terisi (${input.waitlistCount} waitlist)`
    : `${input.confirmedCount} terdaftar`;

  await postDiscordWebhook(env.DISCORD_WEBHOOK_ADMIN, {
    embeds: [
      {
        title: `${statusLabel} — @${input.username}`,
        url: `${SITE_URL}/events/${encodeURIComponent(input.eventSlug)}`,
        color: input.action === 'cancel' ? COLOR_AMBER : COLOR_EMERALD,
        fields: [
          { name: 'Event', value: input.eventTitle, inline: false },
          { name: 'Kapasitas Saat Ini', value: quotaStr, inline: true },
          ...(input.ticketCode ? [{ name: 'Kode Tiket', value: `\`${input.ticketCode}\``, inline: true }] : []),
          ...(input.note ? [{ name: 'Catatan Peserta', value: input.note, inline: false }] : []),
        ],
        footer: { text: 'KarawangDev Admin Ops' },
        timestamp: new Date().toISOString(),
      },
    ],
  });
}

export async function notifyDiscordMilestoneReached(
  env: Env,
  input: {
    key: string;
    category: 'members' | 'projects' | 'events';
    threshold: number;
    title: string;
    description: string;
    unitLabel: string;
    currentValue: number;
  }
): Promise<void> {
  const milestonesUrl = `${SITE_URL}/milestones`;
  const ctaUrl =
    input.category === 'members'
      ? `${SITE_URL}/leaderboard`
      : input.category === 'projects'
        ? `${SITE_URL}/showcase`
        : `${SITE_URL}/events`;

  await postDiscordWebhook(env.DISCORD_WEBHOOK_ANNOUNCEMENTS, {
    content: `🎉 **NEW MILESTONE UNLOCKED!** KarawangDev resmi menembus **${input.threshold} ${input.unitLabel}**!`,
    embeds: [
      {
        title: `Milestone Tercapai: ${input.title}`,
        url: milestonesUrl,
        description: input.description,
        color: COLOR_AMBER,
        fields: [
          {
            name: 'Target Tercapai',
            value: `${input.threshold} ${input.unitLabel}`,
            inline: true,
          },
          {
            name: 'Total Saat Ini',
            value: `${input.currentValue} ${input.unitLabel}`,
            inline: true,
          },
          {
            name: 'Lihat Linimasa',
            value: `[Detail Milestones ↗](${milestonesUrl}) · [Buka Portal ↗](${ctaUrl})`,
            inline: false,
          },
        ],
        thumbnail: { url: `${SITE_URL}/logo-square.png` },
        footer: { text: `KarawangDev Auto-Milestone // ${input.key}` },
        timestamp: new Date().toISOString(),
      },
    ],
  });
}

export async function notifyDiscordPartnerApplication(
  env: Env,
  input: {
    organizationName: string;
    contactName: string;
    contactHandle: string;
    category: string;
    notes: string;
    websiteUrl: string | null;
  }
): Promise<void> {
  await postDiscordWebhook(env.DISCORD_WEBHOOK_ADMIN, {
    content: `🤝 Pengajuan **Community Partner** baru masuk untuk direview di [/admin](${SITE_URL}/admin)!`,
    embeds: [
      {
        title: input.organizationName,
        url: `${SITE_URL}/admin`,
        description: input.notes.slice(0, 350),
        color: COLOR_AMBER,
        fields: [
          { name: 'PIC', value: input.contactName, inline: true },
          { name: 'Kontak', value: input.contactHandle, inline: true },
          { name: 'Kategori', value: input.category, inline: true },
          ...(input.websiteUrl ? [{ name: 'Website', value: input.websiteUrl, inline: false }] : []),
        ],
        footer: { text: 'KarawangDev Partner Queue' },
        timestamp: new Date().toISOString(),
      },
    ],
  });
}

export function scheduleDiscordTask(locals: App.Locals, task: Promise<unknown>): void {
  const runtime = locals.runtime as { ctx?: { waitUntil?: (p: Promise<unknown>) => void } } | undefined;
  const safeTask = task.catch(() => {});
  if (runtime?.ctx?.waitUntil) {
    runtime.ctx.waitUntil(safeTask);
  }
}

export async function sendWeeklyDigestToDiscord(
  env: Env,
  db: D1Database
): Promise<{ ok: boolean; error?: string; summary: Record<string, number> }> {
  const [leaders, projects, events, memberCount] = await Promise.all([
    getBuilderLeaderboard(db),
    getRankedMemberProjects(db, ''),
    getEvents(db),
    getMemberCount(db),
  ]);

  const topLeaders = leaders.slice(0, 5);
  const topProjects = projects.slice(0, 3);
  const upcomingReal = events
    .filter((ev) => ev.status === 'upcoming' && Number(ev.is_demo) === 0)
    .slice(0, 2);

  const leaderLines =
    topLeaders.length > 0
      ? topLeaders
          .map((b, i) => {
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `**#${i + 1}**`;
            return `${medal} [@${b.username}](${SITE_URL}/u/${encodeURIComponent(b.username)}) — **${b.score} PTS** (${b.project_count} repo · ${b.upvotes_received} upvote)`;
          })
          .join('\n')
      : '_Belum ada data leaderboard minggu ini._';

  const projectLines =
    topProjects.length > 0
      ? topProjects
          .map(
            (p, i) =>
              `**${i + 1}. [${p.name}](${p.repo_url})** — **${p.upvotes} upvote** · oleh @${p.author_username || 'karawangdev'}`
          )
          .join('\n')
      : '_Belum ada project di Showcase. Ayo submit repo-mu!_';

  const eventLines =
    upcomingReal.length > 0
      ? upcomingReal
          .map((ev) => {
            const slotInfo = ev.quota
              ? `${ev.confirmed_count}/${ev.quota} kursi`
              : `${ev.confirmed_count} RSVP`;
            return `• **[${ev.title}](${SITE_URL}/events/${encodeURIComponent(ev.slug)})** (${ev.event_date} · ${slotInfo})`;
          })
          .join('\n')
      : `_Belum ada agenda meetup resmi mendatang. Pantau terus [halaman Events](${SITE_URL}/events) atau ajukan topikmu!_`;

  const result = await postDiscordWebhook(env.DISCORD_WEBHOOK_WEEKLY_DIGEST, {
    content: `📊 **KarawangDev Weekly Digest** — Update Leaderboard, Project Showcase & Agenda Minggu Ini!`,
    embeds: [
      {
        title: 'Ringkasan Ekosistem Developer Karawang',
        url: `${SITE_URL}/leaderboard`,
        color: COLOR_EMERALD,
        fields: [
          {
            name: '🏆 Top Builder Leaderboard',
            value: leaderLines,
            inline: false,
          },
          {
            name: '🚀 Top Showcase Projects',
            value: projectLines,
            inline: false,
          },
          {
            name: '📅 Agenda Meetup Terdekat',
            value: eventLines,
            inline: false,
          },
          {
            name: 'Statistik Portal',
            value: `**${memberCount}** Member Terdaftar · **${projects.length}** Project Member Showcase · [Buka Portal ↗](${SITE_URL})`,
            inline: false,
          },
        ],
        footer: { text: 'KarawangDev Weekly Digest · Setiap Senin 09:00 WIB' },
        timestamp: new Date().toISOString(),
      },
    ],
  });

  return {
    ...result,
    summary: {
      members: memberCount,
      leaders: topLeaders.length,
      projects: topProjects.length,
      upcomingEvents: upcomingReal.length,
    },
  };
}

function formatReleaseUrl(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  if (rawUrl.startsWith('/')) return `${SITE_URL}${rawUrl}`;
  return null;
}

function formatReleaseField(release: WebReleaseItem): DiscordEmbedField {
  const highlights = parseReleaseHighlights(release.highlights);
  const bullets = highlights.map((item) => `• ${item}`).join('\n');
  const ctaUrl = formatReleaseUrl(release.cta_url);
  const ctaLine = ctaUrl
    ? `\n[${release.cta_label || 'Coba Fitur ↗'}](${ctaUrl})`
    : '';
  const body = [release.summary, bullets, ctaLine].filter(Boolean).join('\n');
  const categoryTag =
    release.category === 'fix'
      ? 'FIX'
      : release.category === 'improvement'
        ? 'IMPROVEMENT'
        : release.category === 'ecosystem'
          ? 'ECOSYSTEM'
          : 'NEW FEATURE';

  return {
    name: `[${release.version}] ${release.title} · ${categoryTag}`.slice(0, 256),
    value: body.slice(0, 1020),
    inline: false,
  };
}

export async function sendWebReleaseAnnouncementToDiscord(
  env: Env,
  db: D1Database,
  options?: { releaseId?: number }
): Promise<{
  ok: boolean;
  skipped?: boolean;
  error?: string;
  count: number;
  versions: string[];
}> {
  let releases: WebReleaseItem[] = [];

  if (options?.releaseId) {
    const single = await getWebReleaseById(db, options.releaseId);
    if (!single) {
      return {
        ok: false,
        error: 'Entri changelog tidak ditemukan.',
        count: 0,
        versions: [],
      };
    }
    releases = [single];
  } else {
    releases = await getQueuedWebReleases(db);
  }

  if (releases.length === 0) {
    return {
      ok: true,
      skipped: true,
      count: 0,
      versions: [],
    };
  }

  const changelogUrl = `${SITE_URL}/changelog`;
  const single = releases.length === 1 ? releases[0] : null;
  const headline = single
    ? `🚀 **Update Web KarawangDev (${single.version})** — ${single.title}`
    : `🚀 **KarawangDev Friday Ship Notes** — ${releases.length} pembaruan baru kini live di website!`;

  let fields: DiscordEmbedField[];
  if (single) {
    const highlights = parseReleaseHighlights(single.highlights);
    const ctaUrl = formatReleaseUrl(single.cta_url);
    fields = [
      ...(highlights.length > 0
        ? [
            {
              name: 'Yang Baru di Rilis Ini',
              value: highlights.map((item) => `• ${item}`).join('\n').slice(0, 1020),
              inline: false,
            },
          ]
        : []),
      {
        name: 'Tautan',
        value: [
          ctaUrl ? `[${single.cta_label || 'Coba Fitur ↗'}](${ctaUrl})` : null,
          `[Semua Catatan Rilis (/changelog) ↗](${changelogUrl})`,
        ]
          .filter(Boolean)
          .join(' · '),
        inline: false,
      },
    ];
  } else {
    fields = [
      ...releases.slice(0, 8).map(formatReleaseField),
      {
        name: 'Release Log Lengkap',
        value: `[Baca semua catatan rilis di /changelog ↗](${changelogUrl})`,
        inline: false,
      },
    ];
  }

  const result = await postDiscordWebhook(env.DISCORD_WEBHOOK_ANNOUNCEMENTS, {
    content: headline,
    embeds: [
      {
        title: single
          ? `${single.version} — ${single.title}`
          : `Ship Notes (${releases.map((r) => r.version).join(' · ')})`,
        url: changelogUrl,
        description: single
          ? single.summary.slice(0, 350)
          : 'Rangkuman fitur, perbaikan, dan peningkatan terbaru ekosistem KarawangDev.com.',
        color: COLOR_INDIGO,
        fields,
        thumbnail: { url: `${SITE_URL}/logo-square.png` },
        footer: { text: 'KarawangDev Release Radar · Setiap Jumat 17:00 WIB' },
        timestamp: new Date().toISOString(),
      },
    ],
  });

  if (!result.ok) {
    return {
      ok: false,
      error: result.error,
      count: 0,
      versions: [],
    };
  }

  const ids = releases.map((r) => r.id);
  await markWebReleasesPublished(db, ids, true);

  return {
    ok: true,
    skipped: false,
    count: releases.length,
    versions: releases.map((r) => r.version),
  };
}

export async function notifyDiscordJobSubmitted(
  env: Env,
  input: {
    title: string;
    companyName: string;
    jobType: string;
    workMode: string;
    location: string;
    postedByUsername: string;
  }
): Promise<void> {
  await postDiscordWebhook(env.DISCORD_WEBHOOK_ADMIN, {
    content: `💼 Pengajuan lowongan/proyek baru dari **@${input.postedByUsername}** menunggu review di [/admin](${SITE_URL}/admin)!`,
    embeds: [
      {
        title: `${input.title} — ${input.companyName}`,
        url: `${SITE_URL}/admin`,
        color: COLOR_AMBER,
        fields: [
          { name: 'Tipe', value: input.jobType.toUpperCase(), inline: true },
          { name: 'Mode', value: input.workMode.toUpperCase(), inline: true },
          { name: 'Lokasi', value: input.location, inline: true },
        ],
        footer: { text: 'KarawangDev Jobs Queue' },
        timestamp: new Date().toISOString(),
      },
    ],
  });
}

export async function notifyDiscordJobApproved(
  env: Env,
  input: {
    title: string;
    companyName: string;
    jobType: string;
    workMode: string;
    location: string;
    salaryRange: string | null;
    applyUrl: string;
  }
): Promise<void> {
  const jobsUrl = `${SITE_URL}/jobs`;
  await postDiscordWebhook(env.DISCORD_WEBHOOK_ANNOUNCEMENTS, {
    content: `💼 **Lowongan / Proyek Baru di KarawangDev Jobs Board!**`,
    embeds: [
      {
        title: `${input.title} — ${input.companyName}`,
        url: jobsUrl,
        color: COLOR_EMERALD,
        fields: [
          { name: 'Tipe & Mode', value: `${input.jobType.toUpperCase()} · ${input.workMode.toUpperCase()}`, inline: true },
          { name: 'Lokasi', value: input.location, inline: true },
          ...(input.salaryRange ? [{ name: 'Kompensasi', value: input.salaryRange, inline: true }] : []),
          {
            name: 'Lihat Detail & Lamar',
            value: `[Buka Jobs Board ↗](${jobsUrl}) · [Apply Link ↗](${input.applyUrl})`,
            inline: false,
          },
        ],
        footer: { text: 'KarawangDev Tech Jobs' },
        timestamp: new Date().toISOString(),
      },
    ],
  });
}
