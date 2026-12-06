import { notifyDiscordMilestoneReached } from './discord';

export type MilestoneCategory = 'members' | 'projects' | 'events';

export interface AutoMilestoneSpec {
  key: string;
  category: MilestoneCategory;
  threshold: number;
  unitLabel: string;
  cmd: string;
  title: string;
  description: string;
}

export interface AchievedMilestoneRow {
  key: string;
  category: MilestoneCategory;
  threshold: number;
  title: string;
  achieved_at: string;
  reached_value: number;
}

export interface MilestoneTrackSummary {
  category: MilestoneCategory;
  categoryLabel: string;
  unitLabel: string;
  currentValue: number;
  nextTarget: AutoMilestoneSpec | null;
  progressPercent: number;
}

export interface AutoMilestoneEvaluation {
  spec: AutoMilestoneSpec;
  currentValue: number;
  unlocked: boolean;
  achievedAt: string | null;
  progressPercent: number;
}

export const AUTO_MILESTONE_SPECS: AutoMilestoneSpec[] = [
  // Members milestones
  {
    key: 'members_10',
    category: 'members',
    threshold: 10,
    unitLabel: 'Developers',
    cmd: 'members.count >= 10',
    title: 'Squad Pertama: 10 Developers',
    description: '10 builder pertama Karawang resmi login GitHub dan mengklaim serial Developer Pass.',
  },
  {
    key: 'members_25',
    category: 'members',
    threshold: 25,
    unitLabel: 'Developers',
    cmd: 'members.count >= 25',
    title: 'Gelombang Awal: 25 Developers',
    description: '25 developer dari berbagai kecamatan & kampus di Karawang terhubung dalam satu direktori.',
  },
  {
    key: 'members_50',
    category: 'members',
    threshold: 50,
    unitLabel: 'Developers',
    cmd: 'members.count >= 50',
    title: '50 Engineers Lokal Terdaftar',
    description: 'Setengah ratus developer lokal aktif berbagi karya, skill, dan kolaborasi open-source.',
  },
  {
    key: 'members_100',
    category: 'members',
    threshold: 100,
    unitLabel: 'Developers',
    cmd: 'members.count >= 100',
    title: 'Century Builders: 100 Developers',
    description: 'Tembus 100 anggota terdaftar dengan Developer Pass aktif di KarawangDev.',
  },
  {
    key: 'members_250',
    category: 'members',
    threshold: 250,
    unitLabel: 'Developers',
    cmd: 'members.count >= 250',
    title: '250+ Talenta Digital Karawang',
    description: 'Jejaring 250 builder lintas stack dari kawasan industri hingga penggiat indie lokal.',
  },
  {
    key: 'members_500',
    category: 'members',
    threshold: 500,
    unitLabel: 'Developers',
    cmd: 'members.count >= 500',
    title: '500 Builders Network',
    description: '500 developer Karawang tergabung dalam ekosistem open-source terbuka.',
  },
  {
    key: 'members_1000',
    category: 'members',
    threshold: 1000,
    unitLabel: 'Developers',
    cmd: 'members.count >= 1000',
    title: '1.000 Karawang Open-Source Force',
    description: 'Seribu developer dan kreator teknologi Karawang dalam satu markas terbuka.',
  },

  // Showcase project milestones
  {
    key: 'projects_5',
    category: 'projects',
    threshold: 5,
    unitLabel: 'Karya Showcase',
    cmd: 'showcase.count >= 5',
    title: '5 Karya Open-Source Perdana',
    description: 'Lima repositori pertama resmi tampil di etalase Showcase KarawangDev.',
  },
  {
    key: 'projects_10',
    category: 'projects',
    threshold: 10,
    unitLabel: 'Karya Showcase',
    cmd: 'showcase.count >= 10',
    title: '10 Proyek Dirilis Komunitas',
    description: 'Sepuluh software nyata karya builder Karawang terpajang dan bisa di-upvote publik.',
  },
  {
    key: 'projects_25',
    category: 'projects',
    threshold: 25,
    unitLabel: 'Karya Showcase',
    cmd: 'showcase.count >= 25',
    title: '25 Repositori Aktif Lokal',
    description: 'Dua puluh lima tools, library, dan web app lahir dari komunitas developer Karawang.',
  },
  {
    key: 'projects_50',
    category: 'projects',
    threshold: 50,
    unitLabel: 'Karya Showcase',
    cmd: 'showcase.count >= 50',
    title: '50 Karya Digital Karawang',
    description: '50 proyek komunitas terkumpul di direktori terbuka.',
  },
  {
    key: 'projects_100',
    category: 'projects',
    threshold: 100,
    unitLabel: 'Karya Showcase',
    cmd: 'showcase.count >= 100',
    title: '100 Open-Source Ships',
    description: 'Seratus karya perangkat lunak tervalidasi komunitas KarawangDev.',
  },

  // Meetup / Events milestones
  {
    key: 'events_1',
    category: 'events',
    threshold: 1,
    unitLabel: 'Meetup Komunitas',
    cmd: 'events.real >= 1',
    title: 'Meetup / Stage Perdana',
    description: 'Agenda kopdar atau sesi live sharing resmi pertama diumumkan & dibuka RSVP-nya.',
  },
  {
    key: 'events_5',
    category: 'events',
    threshold: 5,
    unitLabel: 'Meetup Komunitas',
    cmd: 'events.real >= 5',
    title: '5 Sesi Kopdar & Workshop',
    description: 'Lima kali pertemuan rutin teknis lintas developer Karawang terlaksana.',
  },
  {
    key: 'events_10',
    category: 'events',
    threshold: 10,
    unitLabel: 'Meetup Komunitas',
    cmd: 'events.real >= 10',
    title: '10 Event Komunitas Aktif',
    description: 'Sepuluh meetup, hackathon kecil, atau workshop kolaborasi partner sukses digelar.',
  },
  {
    key: 'events_25',
    category: 'events',
    threshold: 25,
    unitLabel: 'Meetup Komunitas',
    cmd: 'events.real >= 25',
    title: '25 Agenda Kolaborasi',
    description: 'Dua puluh lima agenda komunitas memperkuat ekosistem teknologi Karawang.',
  },
];

const ID_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function formatMilestoneDate(isoDate: string): string {
  const normalized = isoDate.includes('T') ? isoDate : `${isoDate.replace(' ', 'T')}Z`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const wib = new Date(parsed.getTime() + 7 * 60 * 60 * 1000);
  const d = wib.getUTCDate();
  const m = ID_MONTHS[wib.getUTCMonth()] ?? 'Des';
  const y = wib.getUTCFullYear();
  return `${d} ${m} ${y}`;
}

export async function getAchievedMilestones(db: D1Database): Promise<AchievedMilestoneRow[]> {
  try {
    const res = await db
      .prepare(
        `SELECT key, category, threshold, title, achieved_at, reached_value
         FROM community_milestones
         ORDER BY achieved_at ASC, threshold ASC`
      )
      .all<AchievedMilestoneRow>();
    return res.results ?? [];
  } catch {
    return [];
  }
}

export async function checkAndSyncMilestones(db: D1Database, env?: Env): Promise<AchievedMilestoneRow[]> {
  try {
    const countsRow = await db
      .prepare(
        `SELECT
           (SELECT COUNT(*) FROM members) AS members_count,
           (SELECT COUNT(*) FROM projects WHERE is_active = 1) AS projects_count,
           (SELECT COUNT(*) FROM events WHERE COALESCE(is_demo, 0) = 0) AS events_count`
      )
      .first<{ members_count: number; projects_count: number; events_count: number }>();

    if (!countsRow) return [];

    const valuesByCategory: Record<MilestoneCategory, number> = {
      members: Number(countsRow.members_count ?? 0),
      projects: Number(countsRow.projects_count ?? 0),
      events: Number(countsRow.events_count ?? 0),
    };

    const newlyUnlocked: AchievedMilestoneRow[] = [];

    for (const spec of AUTO_MILESTONE_SPECS) {
      const currentValue = valuesByCategory[spec.category];
      if (currentValue < spec.threshold) continue;

      const insertRes = await db
        .prepare(
          `INSERT OR IGNORE INTO community_milestones (key, category, threshold, title, achieved_at, reached_value)
           VALUES (?, ?, ?, ?, datetime('now'), ?)`
        )
        .bind(spec.key, spec.category, spec.threshold, spec.title, currentValue)
        .run();

      if ((insertRes.meta?.changes ?? 0) > 0) {
        const unlockedRow: AchievedMilestoneRow = {
          key: spec.key,
          category: spec.category,
          threshold: spec.threshold,
          title: spec.title,
          achieved_at: new Date().toISOString(),
          reached_value: currentValue,
        };
        newlyUnlocked.push(unlockedRow);

        if (env) {
          await notifyDiscordMilestoneReached(env, {
            key: spec.key,
            category: spec.category,
            threshold: spec.threshold,
            title: spec.title,
            description: spec.description,
            unitLabel: spec.unitLabel,
            currentValue,
          });
        }
      }
    }

    return newlyUnlocked;
  } catch {
    return [];
  }
}

export function buildAutoMilestoneSnapshot(
  counts: { members: number; projects: number; events: number },
  achievedRows: AchievedMilestoneRow[]
): {
  evaluations: AutoMilestoneEvaluation[];
  tracks: MilestoneTrackSummary[];
  unlockedCount: number;
} {
  const achievedMap = new Map(achievedRows.map((row) => [row.key, row]));

  const evaluations: AutoMilestoneEvaluation[] = AUTO_MILESTONE_SPECS.map((spec) => {
    const currentValue = counts[spec.category];
    const row = achievedMap.get(spec.key);
    const unlocked = Boolean(row) || currentValue >= spec.threshold;
    const progressPercent = unlocked
      ? 100
      : Math.min(99, Math.max(0, Math.round((currentValue / spec.threshold) * 100)));

    return {
      spec,
      currentValue,
      unlocked,
      achievedAt: row?.achieved_at ?? null,
      progressPercent,
    };
  });

  const categories: Array<{ category: MilestoneCategory; label: string; unitLabel: string }> = [
    { category: 'members', label: 'Developer Terdaftar', unitLabel: 'Developers' },
    { category: 'projects', label: 'Karya Showcase', unitLabel: 'Projects' },
    { category: 'events', label: 'Meetup & Event', unitLabel: 'Meetups' },
  ];

  const tracks: MilestoneTrackSummary[] = categories.map((cat) => {
    const currentValue = counts[cat.category];
    const nextEval = evaluations.find((ev) => ev.spec.category === cat.category && !ev.unlocked) ?? null;
    const progressPercent = nextEval
      ? Math.min(99, Math.max(0, Math.round((currentValue / nextEval.spec.threshold) * 100)))
      : 100;

    return {
      category: cat.category,
      categoryLabel: cat.label,
      unitLabel: cat.unitLabel,
      currentValue,
      nextTarget: nextEval?.spec ?? null,
      progressPercent,
    };
  });

  return {
    evaluations,
    tracks,
    unlockedCount: evaluations.filter((ev) => ev.unlocked).length,
  };
}
