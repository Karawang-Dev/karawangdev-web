import { computeBuilderScore, getKarawangCodingShift } from './member';
import {
  inferShowcaseTopic,
  isValidShowcaseTopic,
  normalizeShowcaseTopic,
  SHOWCASE_TOPICS,
  type ShowcaseTopicId,
} from './showcase';

export interface EventAttendeePreview {
  username: string;
  name: string | null;
  avatar_url: string | null;
}

export interface EventRsvpRecord {
  id: number;
  event_id: number;
  member_id: number;
  status: 'confirmed' | 'waitlist' | 'cancelled';
  ticket_code: string;
  note: string | null;
  attended: number;
  created_at: string;
}

export interface AdminEventRsvpRow extends EventRsvpRecord {
  username: string;
  name: string | null;
  avatar_url: string | null;
  role: string | null;
  zone: string | null;
}

export interface EventItem {
  id: number;
  title: string;
  slug: string;
  description: string;
  event_date: string;
  location: string;
  registration_url: string | null;
  status: string;
  is_demo: number;
  partner_id: number | null;
  partner_name: string | null;
  partner_slug: string | null;
  partner_logo_url: string | null;
  partner_website_url: string | null;
  event_format: 'offline' | 'online' | 'hybrid';
  venue_address: string | null;
  latitude: number | null;
  longitude: number | null;
  maps_url: string | null;
  quota: number | null;
  duration_minutes: number;
  speaker_name: string | null;
  rsvp_enabled: number;
  confirmed_count: number;
  waitlist_count: number;
  my_rsvp?: EventRsvpRecord | null;
  attendees?: EventAttendeePreview[];
}

export interface CommunityPartner {
  id: number;
  name: string;
  slug: string;
  logo_url: string | null;
  website_url: string | null;
  category: string;
  description: string | null;
  is_active: number;
}

export interface PartnerApplicationInput {
  organizationName: string;
  contactName: string;
  contactHandle: string;
  websiteUrl: string | null;
  category: string;
  notes: string;
}

export interface ProjectItem {
  id: number;
  name: string;
  slug: string;
  description: string;
  repo_url: string;
  live_url: string | null;
  tech_stack: string | null;
  is_active: number;
  category: string;
  topic: ShowcaseTopicId;
  landing_slug?: string | null;
  collab_open?: number;
  collab_roles?: string | null;
  collab_note?: string | null;
  feedback_count?: number;
  author_username: string | null;
  author_avatar: string | null;
}

export type ProjectFeedbackTag = 'praise' | 'suggestion' | 'collab' | 'bug';

export interface ProjectFeedbackItem {
  id: number;
  project_id: number;
  member_id: number;
  tag: ProjectFeedbackTag;
  message: string;
  created_at: string;
  username: string;
  name: string | null;
  avatar_url: string | null;
}

export type DevlogMood = 'shipping' | 'wfc' | 'til' | 'stuck';

export interface DevlogItem {
  id: number;
  member_id: number;
  project_id: number | null;
  mood: DevlogMood;
  location: string | null;
  content: string;
  created_at: string;
  username: string;
  name: string | null;
  avatar_url: string | null;
  project_name: string | null;
  project_slug: string | null;
  landing_slug: string | null;
}

export interface ProjectPageRecord {
  id: number;
  project_id: number;
  slug: string;
  preset: string;
  accent: string;
  tagline: string | null;
  install_cmd: string | null;
  cta_label: string | null;
  cta_url: string | null;
  hero_image_url: string | null;
  terminal_preview: string | null;
  highlights_json: string | null;
  show_readme: number;
  readme_markdown: string | null;
  latest_version: string | null;
  release_url: string | null;
  is_published: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectLandingView {
  page: ProjectPageRecord;
  project: RankedProjectItem;
}

export interface UpsertProjectPageInput {
  projectId: number;
  slug: string;
  preset: string;
  accent: string;
  tagline: string | null;
  installCmd: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  heroImageUrl: string | null;
  terminalPreview: string | null;
  highlightsJson: string | null;
  showReadme: number;
  readmeMarkdown: string | null;
  latestVersion: string | null;
  releaseUrl: string | null;
  isPublished: number;
}

export interface RankedProjectItem extends ProjectItem {
  upvotes: number;
  has_voted: boolean;
  rank: number;
}

export interface BuilderLeaderboardEntry {
  id: number;
  username: string;
  name: string | null;
  avatar_url: string | null;
  bio: string | null;
  zone: string | null;
  affiliation: string | null;
  availability: string | null;
  role: string | null;
  skills: string | null;
  created_at: string;
  project_count: number;
  upvotes_received: number;
  upvotes_given: number;
  referral_count: number;
  completed_referral_count: number;
  referral_points: number;
  score: number;
  builder_rank: number;
}

export interface CreateMemberProjectInput {
  name: string;
  description: string;
  repoUrl: string;
  liveUrl?: string | null;
  techStack: string | null;
  topic?: string | null;
  authorUsername: string;
  authorAvatar: string | null;
}

export interface GitHubUserInput {
  githubId: number;
  username: string;
  name: string | null;
  avatarUrl: string | null;
  bio: string | null;
}

export interface MemberProfile {
  id: number;
  github_id: number;
  username: string;
  name: string | null;
  avatar_url: string | null;
  bio: string | null;
  zone: string | null;
  affiliation: string | null;
  availability: string | null;
  role: string | null;
  skills: string | null;
  website_url: string | null;
  linkedin_url: string | null;
  x_url: string | null;
  instagram_url: string | null;
  vibe: string | null;
  featured_repos: string | null;
  referred_by_id: number | null;
  invited_by_username: string | null;
  is_admin: number;
  community_badges: string | null;
  created_at: string;
}

export interface UpdateMemberProfileInput {
  role: string | null;
  zone: string | null;
  affiliation: string | null;
  bio: string | null;
  skills: string | null;
  websiteUrl: string | null;
  linkedinUrl?: string | null;
  xUrl?: string | null;
  instagramUrl?: string | null;
  vibe?: string | null;
  availability?: string | null;
}

export async function getMemberCount(db: D1Database): Promise<number> {
  try {
    const row = await db.prepare('SELECT COUNT(*) as total FROM members').first<{ total: number }>();
    return row?.total ?? 0;
  } catch {
    return 0;
  }
}

export async function upsertMemberWithStatus(
  db: D1Database,
  input: GitHubUserInput
): Promise<{ id: number; isNew: boolean }> {
  const existing = await db
    .prepare('SELECT id FROM members WHERE github_id = ? LIMIT 1')
    .bind(input.githubId)
    .first<{ id: number }>();

  // Update in place when the member already exists so SQLite AUTOINCREMENT does not burn IDs on re-logins.
  if (existing) {
    await db
      .prepare(
        `UPDATE members
         SET username = ?,
             name = COALESCE(NULLIF(name, ''), ?),
             avatar_url = ?,
             bio = COALESCE(NULLIF(bio, ''), ?),
             updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(input.username, input.name, input.avatarUrl, input.bio, existing.id)
      .run();

    return { id: existing.id, isNew: false };
  }

  await db
    .prepare(
      `INSERT INTO members (github_id, username, name, avatar_url, bio, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(github_id) DO UPDATE SET
         username = excluded.username,
         name = COALESCE(NULLIF(members.name, ''), excluded.name),
         avatar_url = excluded.avatar_url,
         bio = COALESCE(NULLIF(members.bio, ''), excluded.bio),
         updated_at = datetime('now')`
    )
    .bind(input.githubId, input.username, input.name, input.avatarUrl, input.bio)
    .run();

  const row = await db
    .prepare('SELECT id FROM members WHERE github_id = ? LIMIT 1')
    .bind(input.githubId)
    .first<{ id: number }>();

  return { id: row?.id ?? 0, isNew: true };
}

export async function upsertMember(db: D1Database, input: GitHubUserInput): Promise<number> {
  const { id } = await upsertMemberWithStatus(db, input);
  return id;
}

export async function getMemberByUsername(db: D1Database, username: string): Promise<MemberProfile | null> {
  try {
    return await db
      .prepare(
        `SELECT m.id, m.github_id, m.username, m.name, m.avatar_url, m.bio, m.zone, m.affiliation,
                m.role, m.skills, m.website_url, m.linkedin_url, m.x_url, m.instagram_url,
                m.vibe, COALESCE(m.availability, '') AS availability, m.featured_repos, m.referred_by_id,
                ref.username AS invited_by_username,
                COALESCE(m.is_admin, 0) AS is_admin,
                COALESCE(m.community_badges, '') AS community_badges,
                m.created_at
         FROM members m
         LEFT JOIN members ref ON ref.id = m.referred_by_id
         WHERE LOWER(m.username) = LOWER(?)
         LIMIT 1`
      )
      .bind(username)
      .first<MemberProfile>();
  } catch {
    try {
      const fallback = await db
        .prepare(
          `SELECT m.id, m.github_id, m.username, m.name, m.avatar_url, m.bio, m.zone, m.affiliation,
                  m.role, m.skills, m.website_url, m.linkedin_url, m.x_url, m.instagram_url,
                  m.vibe, m.featured_repos, m.referred_by_id,
                  ref.username AS invited_by_username,
                  COALESCE(m.is_admin, 0) AS is_admin,
                  m.created_at
           FROM members m
           LEFT JOIN members ref ON ref.id = m.referred_by_id
           WHERE LOWER(m.username) = LOWER(?)
           LIMIT 1`
        )
        .bind(username)
        .first<Omit<MemberProfile, 'community_badges' | 'availability'>>();
      return fallback ? { ...fallback, community_badges: '', availability: '' } : null;
    } catch {
      return null;
    }
  }
}

export async function setMemberReferredBy(
  db: D1Database,
  memberId: number,
  referrerId: number
): Promise<boolean> {
  if (!memberId || !referrerId || memberId === referrerId) return false;
  try {
    const res = await db
      .prepare(
        `UPDATE members
         SET referred_by_id = ?, updated_at = datetime('now')
         WHERE id = ? AND referred_by_id IS NULL`
      )
      .bind(referrerId, memberId)
      .run();
    return Boolean(res.meta?.changes && res.meta.changes > 0);
  } catch {
    return false;
  }
}

export interface MemberReferralStats {
  referralCount: number;
  completedReferralCount: number;
  referralPoints: number;
}

export async function getMemberReferralStats(
  db: D1Database,
  memberId: number
): Promise<MemberReferralStats> {
  try {
    const row = await db
      .prepare(
        `SELECT
           COUNT(*) AS referral_count,
           SUM(
             CASE
               WHEN LENGTH(TRIM(COALESCE(role, ''))) > 0
                AND LENGTH(TRIM(COALESCE(zone, ''))) > 0
                AND LENGTH(TRIM(COALESCE(skills, ''))) > 0
                AND LENGTH(TRIM(COALESCE(bio, ''))) > 0
               THEN 1 ELSE 0
             END
           ) AS completed_referral_count
         FROM members
         WHERE referred_by_id = ?`
      )
      .bind(memberId)
      .first<{ referral_count: number | null; completed_referral_count: number | null }>();

    const referralCount = Number(row?.referral_count ?? 0);
    const completedReferralCount = Number(row?.completed_referral_count ?? 0);
    const { referralPoints } = computeBuilderScore({
      projectCount: 0,
      upvotesReceived: 0,
      upvotesGiven: 0,
      hasCompleteProfile: false,
      referralCount,
      completedReferralCount,
    });
    return { referralCount, completedReferralCount, referralPoints };
  } catch {
    return { referralCount: 0, completedReferralCount: 0, referralPoints: 0 };
  }
}

export async function updateMemberProfile(
  db: D1Database,
  memberId: number,
  input: UpdateMemberProfileInput
): Promise<void> {
  await db
    .prepare(
      `UPDATE members
       SET role = ?, zone = ?, affiliation = ?, bio = ?, skills = ?, website_url = ?,
           linkedin_url = ?, x_url = ?, instagram_url = ?, vibe = ?, availability = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
    .bind(
      input.role,
      input.zone,
      input.affiliation,
      input.bio,
      input.skills,
      input.websiteUrl,
      input.linkedinUrl ?? null,
      input.xUrl ?? null,
      input.instagramUrl ?? null,
      input.vibe ?? null,
      input.availability ?? '',
      memberId
    )
    .run();
}

export async function getProjectsByAuthor(db: D1Database, username: string): Promise<ProjectItem[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT id, name, slug, description, repo_url, live_url, tech_stack, is_active, category, COALESCE(topic, 'other') AS topic, author_username, author_avatar
         FROM projects
         WHERE is_active = 1 AND category = 'member' AND LOWER(author_username) = LOWER(?)
         ORDER BY id DESC`
      )
      .bind(username)
      .all<ProjectItem>();
    return (results ?? []).map((row) => ({ ...row, topic: normalizeShowcaseTopic(row.topic) }));
  } catch {
    return [];
  }
}

const EVENT_SELECT_SQL = `
  SELECT
    e.id, e.title, e.slug, e.description, e.event_date, e.location, e.registration_url, e.status,
    COALESCE(e.is_demo, 0) AS is_demo,
    e.partner_id,
    cp.name AS partner_name,
    cp.slug AS partner_slug,
    cp.logo_url AS partner_logo_url,
    cp.website_url AS partner_website_url,
    COALESCE(e.event_format, 'offline') AS event_format,
    e.venue_address,
    e.latitude,
    e.longitude,
    e.maps_url,
    e.quota,
    COALESCE(e.duration_minutes, 120) AS duration_minutes,
    e.speaker_name,
    COALESCE(e.rsvp_enabled, 1) AS rsvp_enabled
  FROM events e
  LEFT JOIN community_partners cp ON cp.id = e.partner_id
`;

async function hydrateEventsWithRsvp(
  db: D1Database,
  rows: Omit<EventItem, 'confirmed_count' | 'waitlist_count'>[],
  viewerMemberId?: number | null,
  attendeeLimit: number = 12
): Promise<EventItem[]> {
  if (rows.length === 0) return [];

  const countsMap = new Map<number, { confirmed: number; waitlist: number }>();
  const attendeesMap = new Map<number, EventAttendeePreview[]>();
  const myRsvpMap = new Map<number, EventRsvpRecord>();

  try {
    const [countRes, attRes, mineRes] = await Promise.all([
      db
        .prepare(
          `SELECT
             event_id,
             SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed_count,
             SUM(CASE WHEN status = 'waitlist' THEN 1 ELSE 0 END) AS waitlist_count
           FROM event_rsvps
           WHERE status IN ('confirmed', 'waitlist')
           GROUP BY event_id`
        )
        .all<{ event_id: number; confirmed_count: number; waitlist_count: number }>()
        .catch(() => ({ results: [] as { event_id: number; confirmed_count: number; waitlist_count: number }[] })),
      db
        .prepare(
          `SELECT r.event_id, m.username, m.name, m.avatar_url
           FROM event_rsvps r
           JOIN members m ON m.id = r.member_id
           WHERE r.status = 'confirmed'
           ORDER BY r.created_at ASC, r.id ASC`
        )
        .all<{ event_id: number; username: string; name: string | null; avatar_url: string | null }>()
        .catch(() => ({ results: [] as { event_id: number; username: string; name: string | null; avatar_url: string | null }[] })),
      viewerMemberId
        ? db
            .prepare(
              `SELECT id, event_id, member_id, status, ticket_code, note, attended, created_at
               FROM event_rsvps
               WHERE member_id = ?`
            )
            .bind(viewerMemberId)
            .all<EventRsvpRecord>()
            .catch(() => ({ results: [] as EventRsvpRecord[] }))
        : Promise.resolve({ results: [] as EventRsvpRecord[] }),
    ]);

    for (const c of countRes.results ?? []) {
      countsMap.set(c.event_id, {
        confirmed: Number(c.confirmed_count ?? 0),
        waitlist: Number(c.waitlist_count ?? 0),
      });
    }

    for (const a of attRes.results ?? []) {
      const list = attendeesMap.get(a.event_id) ?? [];
      if (list.length < attendeeLimit) {
        list.push({ username: a.username, name: a.name, avatar_url: a.avatar_url });
        attendeesMap.set(a.event_id, list);
      }
    }

    for (const r of mineRes.results ?? []) {
      myRsvpMap.set(r.event_id, r);
    }
  } catch {
    // Fallback cleanly if event_rsvps does not exist yet
  }

  return rows.map((row) => {
    const counts = countsMap.get(row.id) ?? { confirmed: 0, waitlist: 0 };
    return {
      ...row,
      event_format:
        row.event_format === 'online' || row.event_format === 'hybrid' ? row.event_format : 'offline',
      confirmed_count: counts.confirmed,
      waitlist_count: counts.waitlist,
      my_rsvp: myRsvpMap.get(row.id) ?? null,
      attendees: attendeesMap.get(row.id) ?? [],
    };
  });
}

export async function getEvents(db: D1Database, viewerMemberId?: number | null): Promise<EventItem[]> {
  try {
    const { results } = await db
      .prepare(
        `${EVENT_SELECT_SQL}
         ORDER BY
           CASE WHEN e.status = 'upcoming' THEN 0 ELSE 1 END,
           e.event_date ASC`
      )
      .all<Omit<EventItem, 'confirmed_count' | 'waitlist_count'>>();
    return hydrateEventsWithRsvp(db, results ?? [], viewerMemberId, 12);
  } catch {
    return [];
  }
}

export async function getEventBySlug(
  db: D1Database,
  slug: string,
  viewerMemberId?: number | null
): Promise<EventItem | null> {
  try {
    const row = await db
      .prepare(`${EVENT_SELECT_SQL} WHERE e.slug = ? LIMIT 1`)
      .bind(slug)
      .first<Omit<EventItem, 'confirmed_count' | 'waitlist_count'>>();
    if (!row) return null;
    const hydrated = await hydrateEventsWithRsvp(db, [row], viewerMemberId, 100);
    return hydrated[0] ?? null;
  } catch {
    return null;
  }
}

export async function getEventById(
  db: D1Database,
  eventId: number,
  viewerMemberId?: number | null
): Promise<EventItem | null> {
  try {
    const row = await db
      .prepare(`${EVENT_SELECT_SQL} WHERE e.id = ? LIMIT 1`)
      .bind(eventId)
      .first<Omit<EventItem, 'confirmed_count' | 'waitlist_count'>>();
    if (!row) return null;
    const hydrated = await hydrateEventsWithRsvp(db, [row], viewerMemberId, 12);
    return hydrated[0] ?? null;
  } catch {
    return null;
  }
}

function generateTicketCode(eventId: number): string {
  const bytes = new Uint8Array(2);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `KD${String(eventId).padStart(2, '0')}-${hex}`;
}

async function promoteNextWaitlist(db: D1Database, eventId: number): Promise<void> {
  const next = await db
    .prepare(
      `SELECT id FROM event_rsvps
       WHERE event_id = ? AND status = 'waitlist'
       ORDER BY created_at ASC, id ASC
       LIMIT 1`
    )
    .bind(eventId)
    .first<{ id: number }>();

  if (next) {
    await db
      .prepare(`UPDATE event_rsvps SET status = 'confirmed', updated_at = datetime('now') WHERE id = ?`)
      .bind(next.id)
      .run();
  }
}

export interface ReserveSeatResult {
  ok: boolean;
  error?: string;
  statusCode?: number;
  assignedStatus?: 'confirmed' | 'waitlist';
  event?: EventItem | null;
}

export async function reserveEventSeat(
  db: D1Database,
  eventId: number,
  memberId: number,
  note: string | null
): Promise<ReserveSeatResult> {
  const ev = await db
    .prepare(
      `SELECT id, status, COALESCE(is_demo, 0) AS is_demo, COALESCE(rsvp_enabled, 1) AS rsvp_enabled, quota
       FROM events
       WHERE id = ?
       LIMIT 1`
    )
    .bind(eventId)
    .first<{ id: number; status: string; is_demo: number; rsvp_enabled: number; quota: number | null }>();

  if (!ev) {
    return { ok: false, error: 'Event tidak ditemukan.', statusCode: 404 };
  }
  if (Number(ev.is_demo) === 1) {
    return { ok: false, error: 'Event contoh/demo belum membuka reservasi peserta.', statusCode: 403 };
  }
  if (ev.status !== 'upcoming' || Number(ev.rsvp_enabled) !== 1) {
    return { ok: false, error: 'Pendaftaran untuk event ini sudah ditutup.', statusCode: 400 };
  }

  const existing = await db
    .prepare('SELECT id, status, ticket_code FROM event_rsvps WHERE event_id = ? AND member_id = ? LIMIT 1')
    .bind(eventId, memberId)
    .first<{ id: number; status: string; ticket_code: string }>();

  if (existing && existing.status === 'confirmed') {
    await db
      .prepare(`UPDATE event_rsvps SET note = ?, updated_at = datetime('now') WHERE id = ?`)
      .bind(note, existing.id)
      .run();
    const updatedEvent = await getEventById(db, eventId, memberId);
    return { ok: true, assignedStatus: 'confirmed', event: updatedEvent };
  }

  const countRow = await db
    .prepare(
      `SELECT COUNT(*) AS total FROM event_rsvps
       WHERE event_id = ? AND status = 'confirmed' AND member_id != ?`
    )
    .bind(eventId, memberId)
    .first<{ total: number }>();

  const currentConfirmed = Number(countRow?.total ?? 0);
  const hasQuota = ev.quota !== null && Number(ev.quota) > 0;
  let assignedStatus: 'confirmed' | 'waitlist' =
    hasQuota && currentConfirmed >= Number(ev.quota) ? 'waitlist' : 'confirmed';

  const ticketCode = existing?.ticket_code || generateTicketCode(eventId);

  if (existing) {
    await db
      .prepare(
        `UPDATE event_rsvps
         SET status = ?, note = ?, attended = 0, updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(assignedStatus, note, existing.id)
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO event_rsvps (event_id, member_id, status, ticket_code, note)
         VALUES (?, ?, ?, ?, ?)`
      )
      .bind(eventId, memberId, assignedStatus, ticketCode, note)
      .run();
  }

  // Concurrency guard: ensure confirmed count never exceeds quota
  if (assignedStatus === 'confirmed' && hasQuota) {
    const quotaLimit = Number(ev.quota);
    const orderedConfirmed = await db
      .prepare(
        `SELECT member_id FROM event_rsvps
         WHERE event_id = ? AND status = 'confirmed'
         ORDER BY updated_at ASC, id ASC`
      )
      .bind(eventId)
      .all<{ member_id: number }>();
    const list = orderedConfirmed.results ?? [];
    const idx = list.findIndex((r) => r.member_id === memberId);
    if (idx >= quotaLimit) {
      assignedStatus = 'waitlist';
      await db
        .prepare(`UPDATE event_rsvps SET status = 'waitlist', updated_at = datetime('now') WHERE event_id = ? AND member_id = ?`)
        .bind(eventId, memberId)
        .run();
    }
  }

  const updatedEvent = await getEventById(db, eventId, memberId);
  return { ok: true, assignedStatus, event: updatedEvent };
}

export async function cancelEventRsvp(
  db: D1Database,
  eventId: number,
  memberId: number
): Promise<ReserveSeatResult> {
  const existing = await db
    .prepare('SELECT id, status FROM event_rsvps WHERE event_id = ? AND member_id = ? LIMIT 1')
    .bind(eventId, memberId)
    .first<{ id: number; status: string }>();

  if (!existing || existing.status === 'cancelled') {
    const updatedEvent = await getEventById(db, eventId, memberId);
    return { ok: true, event: updatedEvent };
  }

  const wasConfirmed = existing.status === 'confirmed';
  await db
    .prepare(`UPDATE event_rsvps SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?`)
    .bind(existing.id)
    .run();

  if (wasConfirmed) {
    await promoteNextWaitlist(db, eventId);
  }

  const updatedEvent = await getEventById(db, eventId, memberId);
  return { ok: true, event: updatedEvent };
}

export async function getActivePartners(db: D1Database): Promise<CommunityPartner[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT id, name, slug, logo_url, website_url, category, description, is_active
         FROM community_partners
         WHERE is_active = 1
         ORDER BY id ASC`
      )
      .all<CommunityPartner>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function createPartnerApplication(
  db: D1Database,
  input: PartnerApplicationInput
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO partner_applications (organization_name, contact_name, contact_handle, website_url, category, notes)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(
      input.organizationName,
      input.contactName,
      input.contactHandle,
      input.websiteUrl,
      input.category,
      input.notes
    )
    .run();
}

export async function getActiveProjects(db: D1Database, category: 'official' | 'member' = 'official'): Promise<ProjectItem[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT p.id, p.name, p.slug, p.description, p.repo_url, p.live_url, p.tech_stack, p.is_active,
                p.category, COALESCE(p.topic, 'other') AS topic, pp.slug AS landing_slug,
                p.author_username, p.author_avatar
         FROM projects p
         LEFT JOIN project_pages pp ON pp.project_id = p.id AND pp.is_published = 1
         WHERE p.is_active = 1 AND p.category = ?
         ORDER BY p.id DESC`
      )
      .bind(category)
      .all<ProjectItem>();
    return (results ?? []).map((row) => ({ ...row, topic: normalizeShowcaseTopic(row.topic) }));
  } catch {
    return [];
  }
}

export async function getAllActiveProjects(db: D1Database): Promise<ProjectItem[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT p.id, p.name, p.slug, p.description, p.repo_url, p.live_url, p.tech_stack, p.is_active,
                p.category, COALESCE(p.topic, 'other') AS topic, pp.slug AS landing_slug,
                p.author_username, p.author_avatar
         FROM projects p
         LEFT JOIN project_pages pp ON pp.project_id = p.id AND pp.is_published = 1
         WHERE p.is_active = 1
         ORDER BY p.id DESC`
      )
      .all<ProjectItem>();
    return (results ?? []).map((row) => ({ ...row, topic: normalizeShowcaseTopic(row.topic) }));
  } catch {
    return [];
  }
}

export async function createMemberProject(db: D1Database, input: CreateMemberProjectInput): Promise<ShowcaseTopicId> {
  const baseSlug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const slug = `${baseSlug || 'project'}-${Date.now().toString(36)}`;
  const resolvedTopic = isValidShowcaseTopic(input.topic)
    ? normalizeShowcaseTopic(input.topic)
    : inferShowcaseTopic({
        name: input.name,
        description: input.description,
        techStack: input.techStack,
      });

  await db
    .prepare(
      `INSERT INTO projects (name, slug, description, repo_url, live_url, tech_stack, is_active, category, topic, author_username, author_avatar)
       VALUES (?, ?, ?, ?, ?, ?, 1, 'member', ?, ?, ?)`
    )
    .bind(
      input.name,
      slug,
      input.description,
      input.repoUrl,
      input.liveUrl ?? null,
      input.techStack,
      resolvedTopic,
      input.authorUsername,
      input.authorAvatar
    )
    .run();

  return resolvedTopic;
}

export async function updateMemberProjectTopic(
  db: D1Database,
  projectId: number,
  authorUsername: string,
  topic: ShowcaseTopicId
): Promise<boolean> {
  return updateMemberProjectSettings(db, projectId, authorUsername, { topic });
}

export async function updateMemberProjectSettings(
  db: D1Database,
  projectId: number,
  authorUsername: string,
  patch: {
    topic?: ShowcaseTopicId;
    liveUrl?: string | null;
    collabOpen?: boolean;
    collabRoles?: string | null;
    collabNote?: string | null;
  }
): Promise<boolean> {
  const existing = await db
    .prepare(
      `SELECT id, topic, live_url, COALESCE(collab_open, 0) AS collab_open, collab_roles, collab_note
       FROM projects
       WHERE id = ? AND is_active = 1 AND category = 'member' AND LOWER(author_username) = LOWER(?)
       LIMIT 1`
    )
    .bind(projectId, authorUsername)
    .first<{
      id: number;
      topic: string | null;
      live_url: string | null;
      collab_open: number;
      collab_roles: string | null;
      collab_note: string | null;
    }>();

  if (!existing) return false;

  const nextTopic = patch.topic ? normalizeShowcaseTopic(patch.topic) : normalizeShowcaseTopic(existing.topic);
  const nextLiveUrl = patch.liveUrl !== undefined ? patch.liveUrl : existing.live_url;
  const nextCollabOpen =
    patch.collabOpen !== undefined ? (patch.collabOpen ? 1 : 0) : Number(existing.collab_open ?? 0);
  const nextCollabRoles =
    patch.collabRoles !== undefined ? patch.collabRoles : existing.collab_roles;
  const nextCollabNote =
    patch.collabNote !== undefined ? patch.collabNote : existing.collab_note;

  await db
    .prepare(
      `UPDATE projects
       SET topic = ?, live_url = ?, collab_open = ?, collab_roles = ?, collab_note = ?
       WHERE id = ?`
    )
    .bind(nextTopic, nextLiveUrl, nextCollabOpen, nextCollabRoles, nextCollabNote, projectId)
    .run();
  return true;
}

export async function getRankedMemberProjects(
  db: D1Database,
  voterKey: string = ''
): Promise<RankedProjectItem[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT
           p.id, p.name, p.slug, p.description, p.repo_url, p.live_url, p.tech_stack,
           p.is_active, p.category, COALESCE(p.topic, 'other') AS topic, pp.slug AS landing_slug,
           COALESCE(p.collab_open, 0) AS collab_open, p.collab_roles, p.collab_note,
           COALESCE(fc.feedback_count, 0) AS feedback_count,
           p.author_username, p.author_avatar,
           COUNT(u.id) as upvotes,
           MAX(CASE WHEN ? != '' AND u.voter_key = ? THEN 1 ELSE 0 END) as voted_flag
         FROM projects p
         LEFT JOIN project_upvotes u ON u.project_id = p.id
         LEFT JOIN project_pages pp ON pp.project_id = p.id AND pp.is_published = 1
         LEFT JOIN (
           SELECT project_id, COUNT(*) AS feedback_count
           FROM project_feedback
           GROUP BY project_id
         ) fc ON fc.project_id = p.id
         WHERE p.is_active = 1 AND p.category = 'member'
         GROUP BY p.id
         ORDER BY upvotes DESC, p.id DESC`
      )
      .bind(voterKey, voterKey)
      .all<ProjectItem & { upvotes: number; voted_flag: number }>();

    return (results ?? []).map((row, index) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      repo_url: row.repo_url,
      live_url: row.live_url ?? null,
      tech_stack: row.tech_stack,
      is_active: row.is_active,
      category: row.category,
      topic: normalizeShowcaseTopic(row.topic),
      landing_slug: row.landing_slug ?? null,
      collab_open: Number(row.collab_open ?? 0),
      collab_roles: row.collab_roles ?? null,
      collab_note: row.collab_note ?? null,
      feedback_count: Number(row.feedback_count ?? 0),
      author_username: row.author_username,
      author_avatar: row.author_avatar,
      upvotes: Number(row.upvotes ?? 0),
      has_voted: Number(row.voted_flag ?? 0) > 0,
      rank: index + 1,
    }));
  } catch {
    return [];
  }
}

export async function getProjectPagesByAuthor(
  db: D1Database,
  username: string
): Promise<ProjectPageRecord[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT pp.*
         FROM project_pages pp
         JOIN projects p ON p.id = pp.project_id
         WHERE p.is_active = 1 AND LOWER(p.author_username) = LOWER(?)`
      )
      .bind(username)
      .all<ProjectPageRecord>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function getProjectPageBySlug(
  db: D1Database,
  slug: string,
  voterKey: string = ''
): Promise<ProjectLandingView | null> {
  try {
    const page = await db
      .prepare(
        `SELECT pp.*
         FROM project_pages pp
         JOIN projects p ON p.id = pp.project_id
         WHERE LOWER(pp.slug) = LOWER(?) AND pp.is_published = 1 AND p.is_active = 1
         LIMIT 1`
      )
      .bind(slug)
      .first<ProjectPageRecord>();

    if (!page) return null;

    const ranked = await getRankedMemberProjects(db, voterKey);
    let project = ranked.find((item) => item.id === page.project_id) ?? null;

    if (!project) {
      const rawProj = await db
        .prepare(
          `SELECT id, name, slug, description, repo_url, live_url, tech_stack, is_active,
                  category, COALESCE(topic, 'other') AS topic, author_username, author_avatar
           FROM projects WHERE id = ? AND is_active = 1 LIMIT 1`
        )
        .bind(page.project_id)
        .first<ProjectItem>();
      if (!rawProj) return null;
      project = {
        ...rawProj,
        topic: normalizeShowcaseTopic(rawProj.topic),
        landing_slug: page.slug,
        upvotes: 0,
        has_voted: false,
        rank: 0,
      };
    }

    return { page, project };
  } catch {
    return null;
  }
}

export async function getPublishedProjectPageSlugs(
  db: D1Database
): Promise<Array<{ slug: string; updated_at: string }>> {
  try {
    const { results } = await db
      .prepare(
        `SELECT pp.slug, pp.updated_at
         FROM project_pages pp
         JOIN projects p ON p.id = pp.project_id
         WHERE pp.is_published = 1 AND p.is_active = 1
         ORDER BY pp.id DESC`
      )
      .all<{ slug: string; updated_at: string }>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function upsertProjectPage(
  db: D1Database,
  authorUsername: string,
  input: UpsertProjectPageInput
): Promise<{ ok: true; page: ProjectPageRecord } | { ok: false; error: string }> {
  const owned = await db
    .prepare(
      `SELECT id FROM projects
       WHERE id = ? AND is_active = 1 AND LOWER(author_username) = LOWER(?)
       LIMIT 1`
    )
    .bind(input.projectId, authorUsername)
    .first<{ id: number }>();

  if (!owned) {
    return { ok: false, error: 'Project tidak ditemukan atau bukan milik Anda.' };
  }

  const conflict = await db
    .prepare(
      `SELECT project_id FROM project_pages
       WHERE LOWER(slug) = LOWER(?) AND project_id != ?
       LIMIT 1`
    )
    .bind(input.slug, input.projectId)
    .first<{ project_id: number }>();

  if (conflict) {
    return { ok: false, error: `Slug /p/${input.slug} sudah diklaim oleh project lain.` };
  }

  await db
    .prepare(
      `INSERT INTO project_pages (
         project_id, slug, preset, accent, tagline, install_cmd, cta_label, cta_url,
         hero_image_url, terminal_preview, highlights_json, show_readme, readme_markdown,
         latest_version, release_url, is_published, updated_at
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(project_id) DO UPDATE SET
         slug = excluded.slug,
         preset = excluded.preset,
         accent = excluded.accent,
         tagline = excluded.tagline,
         install_cmd = excluded.install_cmd,
         cta_label = excluded.cta_label,
         cta_url = excluded.cta_url,
         hero_image_url = excluded.hero_image_url,
         terminal_preview = excluded.terminal_preview,
         highlights_json = excluded.highlights_json,
         show_readme = excluded.show_readme,
         readme_markdown = excluded.readme_markdown,
         latest_version = excluded.latest_version,
         release_url = excluded.release_url,
         is_published = excluded.is_published,
         updated_at = datetime('now')`
    )
    .bind(
      input.projectId,
      input.slug,
      input.preset,
      input.accent,
      input.tagline,
      input.installCmd,
      input.ctaLabel,
      input.ctaUrl,
      input.heroImageUrl,
      input.terminalPreview,
      input.highlightsJson,
      input.showReadme,
      input.readmeMarkdown,
      input.latestVersion,
      input.releaseUrl,
      input.isPublished
    )
    .run();

  const saved = await db
    .prepare('SELECT * FROM project_pages WHERE project_id = ? LIMIT 1')
    .bind(input.projectId)
    .first<ProjectPageRecord>();

  if (!saved) {
    return { ok: false, error: 'Gagal membaca landing page yang baru disimpan.' };
  }
  return { ok: true, page: saved };
}

export async function deleteProjectPage(
  db: D1Database,
  projectId: number,
  authorUsername: string
): Promise<boolean> {
  const owned = await db
    .prepare(
      `SELECT id FROM projects
       WHERE id = ? AND is_active = 1 AND LOWER(author_username) = LOWER(?)
       LIMIT 1`
    )
    .bind(projectId, authorUsername)
    .first<{ id: number }>();
  if (!owned) return false;
  await db.prepare('DELETE FROM project_pages WHERE project_id = ?').bind(projectId).run();
  return true;
}

export async function toggleProjectUpvote(
  db: D1Database,
  projectId: number,
  voterKey: string,
  memberUsername: string | null = null
): Promise<{ voted: boolean; found: boolean }> {
  const target = await db
    .prepare(`SELECT id FROM projects WHERE id = ? AND is_active = 1 AND category = 'member' LIMIT 1`)
    .bind(projectId)
    .first<{ id: number }>();

  if (!target) {
    return { voted: false, found: false };
  }

  const existing = await db
    .prepare(`SELECT id FROM project_upvotes WHERE project_id = ? AND voter_key = ? LIMIT 1`)
    .bind(projectId, voterKey)
    .first<{ id: number }>();

  if (existing) {
    await db.prepare(`DELETE FROM project_upvotes WHERE id = ?`).bind(existing.id).run();
    return { voted: false, found: true };
  }

  await db
    .prepare(
      `INSERT INTO project_upvotes (project_id, voter_key, member_username)
       VALUES (?, ?, ?)`
    )
    .bind(projectId, voterKey, memberUsername)
    .run();

  return { voted: true, found: true };
}

export async function getBuilderLeaderboard(db: D1Database): Promise<BuilderLeaderboardEntry[]> {
  try {
    const { results } = await db
      .prepare(
        `WITH
           proj_counts AS (
             SELECT LOWER(author_username) AS uname, COUNT(*) AS project_count
             FROM projects
             WHERE is_active = 1 AND category = 'member' AND author_username IS NOT NULL
             GROUP BY LOWER(author_username)
           ),
           recv_votes AS (
             SELECT LOWER(p.author_username) AS uname, COUNT(u.id) AS upvotes_received
             FROM projects p
             JOIN project_upvotes u ON u.project_id = p.id
             WHERE p.is_active = 1 AND p.category = 'member' AND p.author_username IS NOT NULL
             GROUP BY LOWER(p.author_username)
           ),
           given_votes AS (
             SELECT LOWER(member_username) AS uname, COUNT(*) AS upvotes_given
             FROM project_upvotes
             WHERE member_username IS NOT NULL
             GROUP BY LOWER(member_username)
           ),
           referral_stats AS (
             SELECT
               referred_by_id AS ref_id,
               COUNT(*) AS referral_count,
               SUM(
                 CASE
                   WHEN LENGTH(TRIM(COALESCE(role, ''))) > 0
                    AND LENGTH(TRIM(COALESCE(zone, ''))) > 0
                    AND LENGTH(TRIM(COALESCE(skills, ''))) > 0
                    AND LENGTH(TRIM(COALESCE(bio, ''))) > 0
                   THEN 1 ELSE 0
                 END
               ) AS completed_referral_count
             FROM members
             WHERE referred_by_id IS NOT NULL
             GROUP BY referred_by_id
           )
         SELECT
           m.id, m.username, m.name, m.avatar_url, m.bio,
           m.zone, m.affiliation, COALESCE(m.availability, '') AS availability, m.role, m.skills, m.created_at,
           COALESCE(pc.project_count, 0) AS project_count,
           COALESCE(rv.upvotes_received, 0) AS upvotes_received,
           COALESCE(gv.upvotes_given, 0) AS upvotes_given,
           COALESCE(rs.referral_count, 0) AS referral_count,
           COALESCE(rs.completed_referral_count, 0) AS completed_referral_count
         FROM members m
         LEFT JOIN proj_counts pc ON pc.uname = LOWER(m.username)
         LEFT JOIN recv_votes rv ON rv.uname = LOWER(m.username)
         LEFT JOIN given_votes gv ON gv.uname = LOWER(m.username)
         LEFT JOIN referral_stats rs ON rs.ref_id = m.id`
      )
      .all<{
        id: number;
        username: string;
        name: string | null;
        avatar_url: string | null;
        bio: string | null;
        zone: string | null;
        affiliation: string | null;
        availability: string | null;
        role: string | null;
        skills: string | null;
        created_at: string;
        project_count: number;
        upvotes_received: number;
        upvotes_given: number;
        referral_count: number;
        completed_referral_count: number;
      }>();

    const scored = (results ?? []).map((row) => {
      const projectCount = Number(row.project_count ?? 0);
      const upvotesReceived = Number(row.upvotes_received ?? 0);
      const upvotesGiven = Number(row.upvotes_given ?? 0);
      const referralCount = Number(row.referral_count ?? 0);
      const completedReferralCount = Number(row.completed_referral_count ?? 0);
      const hasCompleteProfile = Boolean(
        row.role?.trim() && row.zone?.trim() && row.skills?.trim() && row.bio?.trim()
      );
      const breakdown = computeBuilderScore({
        projectCount,
        upvotesReceived,
        upvotesGiven,
        hasCompleteProfile,
        referralCount,
        completedReferralCount,
      });
      return {
        id: row.id,
        username: row.username,
        name: row.name,
        avatar_url: row.avatar_url,
        bio: row.bio,
        zone: row.zone,
        affiliation: row.affiliation,
        availability: row.availability || null,
        role: row.role,
        skills: row.skills,
        created_at: row.created_at,
        project_count: projectCount,
        upvotes_received: upvotesReceived,
        upvotes_given: upvotesGiven,
        referral_count: referralCount,
        completed_referral_count: completedReferralCount,
        referral_points: breakdown.referralPoints,
        score: breakdown.score,
        builder_rank: 0,
      };
    });

    scored.sort(
      (a, b) =>
        b.score - a.score ||
        b.upvotes_received - a.upvotes_received ||
        b.project_count - a.project_count ||
        a.id - b.id
    );

    return scored.map((entry, idx) => ({
      ...entry,
      builder_rank: idx + 1,
    }));
  } catch {
    return [];
  }
}

export interface PartnerApplicationItem {
  id: number;
  organization_name: string;
  contact_name: string;
  contact_handle: string;
  website_url: string | null;
  category: string;
  notes: string;
  status: string;
  created_at: string;
}

export interface AdminMemberRow {
  id: number;
  github_id: number;
  username: string;
  name: string | null;
  avatar_url: string | null;
  role: string | null;
  zone: string | null;
  is_admin: number;
  community_badges: string;
  created_at: string;
  project_count: number;
}

export type WebReleaseStatus = 'draft' | 'queued' | 'published';
export type WebReleaseCategory = 'feature' | 'improvement' | 'fix' | 'ecosystem';

export interface WebReleaseItem {
  id: number;
  version: string;
  title: string;
  summary: string;
  highlights: string;
  category: WebReleaseCategory;
  cta_label: string | null;
  cta_url: string | null;
  status: WebReleaseStatus;
  source_commit: string | null;
  published_at: string | null;
  discord_announced_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminWebReleaseInput {
  id?: number;
  version: string;
  title: string;
  summary: string;
  highlights: string;
  category: WebReleaseCategory;
  ctaLabel: string | null;
  ctaUrl: string | null;
  status: WebReleaseStatus;
  sourceCommit?: string | null;
}

export interface AdminDashboardData {
  applications: PartnerApplicationItem[];
  partners: CommunityPartner[];
  events: EventItem[];
  projects: ProjectItem[];
  members: AdminMemberRow[];
  releases: WebReleaseItem[];
  jobs: CommunityJobItem[];
}

export type JobType = 'fulltime' | 'parttime' | 'freelance' | 'internship';
export type WorkMode = 'onsite' | 'hybrid' | 'remote';
export type JobStatus = 'pending' | 'approved' | 'closed' | 'rejected';

export interface CommunityJobItem {
  id: number;
  posted_by_member_id: number | null;
  posted_by_username: string | null;
  title: string;
  company_name: string;
  job_type: JobType;
  work_mode: WorkMode;
  location: string;
  salary_range: string | null;
  tech_stack: string | null;
  description: string;
  apply_url: string;
  status: JobStatus;
  expires_at: string;
  created_at: string;
}

export interface AdminPartnerInput {
  id?: number;
  name: string;
  logoUrl: string | null;
  websiteUrl: string | null;
  category: string;
  description: string | null;
  isActive: number;
}

export interface AdminEventInput {
  id?: number;
  title: string;
  description: string;
  eventDate: string;
  location: string;
  registrationUrl: string | null;
  status: 'upcoming' | 'past';
  isDemo: number;
  partnerId: number | null;
  eventFormat: 'offline' | 'online' | 'hybrid';
  venueAddress: string | null;
  latitude: number | null;
  longitude: number | null;
  mapsUrl: string | null;
  quota: number | null;
  durationMinutes: number;
  speakerName: string | null;
  rsvpEnabled: number;
}

function slugifyText(value: string, fallback: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

export async function isMemberAdmin(db: D1Database, memberId: number): Promise<boolean> {
  try {
    const row = await db
      .prepare('SELECT is_admin FROM members WHERE id = ? LIMIT 1')
      .bind(memberId)
      .first<{ is_admin: number }>();
    return Number(row?.is_admin ?? 0) === 1;
  } catch {
    return false;
  }
}

export async function getAdminDashboardData(db: D1Database): Promise<AdminDashboardData> {
  const [applicationsRes, partnersRes, events, projectsRes, membersRes, releasesRes, jobs] = await Promise.all([
    db
      .prepare(
        `SELECT id, organization_name, contact_name, contact_handle, website_url, category, notes, status, created_at
         FROM partner_applications
         ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, id DESC`
      )
      .all<PartnerApplicationItem>()
      .catch(() => ({ results: [] as PartnerApplicationItem[] })),
    db
      .prepare(
        `SELECT id, name, slug, logo_url, website_url, category, description, is_active
         FROM community_partners
         ORDER BY is_active DESC, id ASC`
      )
      .all<CommunityPartner>()
      .catch(() => ({ results: [] as CommunityPartner[] })),
    getEvents(db),
    db
      .prepare(
        `SELECT id, name, slug, description, repo_url, live_url, tech_stack, is_active, category, COALESCE(topic, 'other') AS topic, author_username, author_avatar
         FROM projects
         ORDER BY is_active DESC, id DESC`
      )
      .all<ProjectItem>()
      .then((res) => ({
        results: (res.results ?? []).map((row) => ({ ...row, topic: normalizeShowcaseTopic(row.topic) })),
      }))
      .catch(() => ({ results: [] as ProjectItem[] })),
    db
      .prepare(
        `SELECT
           m.id, m.github_id, m.username, m.name, m.avatar_url, m.role, m.zone,
           COALESCE(m.is_admin, 0) AS is_admin,
           COALESCE(m.community_badges, '') AS community_badges,
           m.created_at,
           COUNT(p.id) AS project_count
         FROM members m
         LEFT JOIN projects p ON LOWER(p.author_username) = LOWER(m.username) AND p.is_active = 1
         GROUP BY m.id
         ORDER BY COALESCE(m.is_admin, 0) DESC, m.id ASC`
      )
      .all<AdminMemberRow>()
      .catch(() => ({ results: [] as AdminMemberRow[] })),
    db
      .prepare(
        `SELECT id, version, title, summary, highlights, category, cta_label, cta_url, status, source_commit, published_at, discord_announced_at, created_at, updated_at
         FROM web_releases
         ORDER BY
           CASE status WHEN 'queued' THEN 0 WHEN 'draft' THEN 1 ELSE 2 END,
           COALESCE(published_at, created_at) DESC,
           id DESC`
      )
      .all<WebReleaseItem>()
      .catch(() => ({ results: [] as WebReleaseItem[] })),
    getAdminJobs(db),
  ]);

  return {
    applications: applicationsRes.results ?? [],
    partners: partnersRes.results ?? [],
    events,
    projects: projectsRes.results ?? [],
    members: membersRes.results ?? [],
    releases: releasesRes.results ?? [],
    jobs,
  };
}

export async function reviewPartnerApplication(
  db: D1Database,
  applicationId: number,
  action: 'approve' | 'reject' | 'delete'
): Promise<boolean> {
  const existing = await db
    .prepare(
      `SELECT id, organization_name, website_url, category, notes, status
       FROM partner_applications
       WHERE id = ?
       LIMIT 1`
    )
    .bind(applicationId)
    .first<PartnerApplicationItem>();

  if (!existing) return false;

  if (action === 'delete') {
    await db.prepare('DELETE FROM partner_applications WHERE id = ?').bind(applicationId).run();
    return true;
  }

  if (action === 'reject') {
    await db
      .prepare(`UPDATE partner_applications SET status = 'rejected' WHERE id = ?`)
      .bind(applicationId)
      .run();
    return true;
  }

  const slug = slugifyText(existing.organization_name, `partner-${existing.id}`);
  await db
    .prepare(
      `INSERT INTO community_partners (name, slug, website_url, category, description, is_active)
       VALUES (?, ?, ?, ?, ?, 1)
       ON CONFLICT(slug) DO UPDATE SET
         website_url = COALESCE(excluded.website_url, community_partners.website_url),
         category = excluded.category,
         description = COALESCE(NULLIF(community_partners.description, ''), excluded.description),
         is_active = 1`
    )
    .bind(
      existing.organization_name,
      slug,
      existing.website_url,
      existing.category || 'community',
      existing.notes
    )
    .run();

  await db
    .prepare(`UPDATE partner_applications SET status = 'approved' WHERE id = ?`)
    .bind(applicationId)
    .run();

  return true;
}

export async function saveAdminPartner(db: D1Database, input: AdminPartnerInput): Promise<void> {
  if (input.id) {
    await db
      .prepare(
        `UPDATE community_partners
         SET name = ?, logo_url = ?, website_url = ?, category = ?, description = ?, is_active = ?
         WHERE id = ?`
      )
      .bind(
        input.name,
        input.logoUrl,
        input.websiteUrl,
        input.category,
        input.description,
        input.isActive,
        input.id
      )
      .run();
    return;
  }

  const baseSlug = slugifyText(input.name, 'partner');
  const existing = await db
    .prepare('SELECT id FROM community_partners WHERE slug = ? LIMIT 1')
    .bind(baseSlug)
    .first<{ id: number }>();
  const slug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

  await db
    .prepare(
      `INSERT INTO community_partners (name, slug, logo_url, website_url, category, description, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      input.name,
      slug,
      input.logoUrl,
      input.websiteUrl,
      input.category,
      input.description,
      input.isActive
    )
    .run();
}

export async function deleteAdminPartner(db: D1Database, partnerId: number): Promise<void> {
  await db.prepare('UPDATE events SET partner_id = NULL WHERE partner_id = ?').bind(partnerId).run();
  await db.prepare('DELETE FROM community_partners WHERE id = ?').bind(partnerId).run();
}

export async function saveAdminEvent(
  db: D1Database,
  input: AdminEventInput
): Promise<{ slug: string; isNew: boolean }> {
  if (input.id) {
    const existingRow = await db
      .prepare('SELECT slug FROM events WHERE id = ? LIMIT 1')
      .bind(input.id)
      .first<{ slug: string }>();

    await db
      .prepare(
        `UPDATE events
         SET title = ?, description = ?, event_date = ?, location = ?, registration_url = ?, status = ?, is_demo = ?, partner_id = ?,
             event_format = ?, venue_address = ?, latitude = ?, longitude = ?, maps_url = ?, quota = ?, duration_minutes = ?, speaker_name = ?, rsvp_enabled = ?
         WHERE id = ?`
      )
      .bind(
        input.title,
        input.description,
        input.eventDate,
        input.location,
        input.registrationUrl,
        input.status,
        input.isDemo,
        input.partnerId,
        input.eventFormat,
        input.venueAddress,
        input.latitude,
        input.longitude,
        input.mapsUrl,
        input.quota,
        input.durationMinutes,
        input.speakerName,
        input.rsvpEnabled,
        input.id
      )
      .run();
    return { slug: existingRow?.slug || '', isNew: false };
  }

  const baseSlug = slugifyText(input.title, 'event');
  const existing = await db
    .prepare('SELECT id FROM events WHERE slug = ? LIMIT 1')
    .bind(baseSlug)
    .first<{ id: number }>();
  const slug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

  const checkinCode = `${slug.replace(/[^a-z0-9]/g, '').slice(0, 6).toUpperCase() || 'MEETUP'}-${Math.floor(10 + Math.random() * 89)}`;

  await db
    .prepare(
      `INSERT INTO events (
         title, slug, description, event_date, location, registration_url, status, is_demo, partner_id,
         event_format, venue_address, latitude, longitude, maps_url, quota, duration_minutes, speaker_name, rsvp_enabled, checkin_code
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      input.title,
      slug,
      input.description,
      input.eventDate,
      input.location,
      input.registrationUrl,
      input.status,
      input.isDemo,
      input.partnerId,
      input.eventFormat,
      input.venueAddress,
      input.latitude,
      input.longitude,
      input.mapsUrl,
      input.quota,
      input.durationMinutes,
      input.speakerName,
      input.rsvpEnabled,
      checkinCode
    )
    .run();

  return { slug, isNew: true };
}

export async function deleteAdminEvent(db: D1Database, eventId: number): Promise<void> {
  await db.prepare('DELETE FROM event_rsvps WHERE event_id = ?').bind(eventId).run();
  await db.prepare('DELETE FROM events WHERE id = ?').bind(eventId).run();
}

export async function getAdminEventRsvps(db: D1Database, eventId: number): Promise<AdminEventRsvpRow[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT
           r.id, r.event_id, r.member_id, r.status, r.ticket_code, r.note, r.attended, r.created_at,
           m.username, m.name, m.avatar_url, m.role, m.zone
         FROM event_rsvps r
         JOIN members m ON m.id = r.member_id
         WHERE r.event_id = ?
         ORDER BY
           CASE r.status WHEN 'confirmed' THEN 0 WHEN 'waitlist' THEN 1 ELSE 2 END,
           r.created_at ASC, r.id ASC`
      )
      .bind(eventId)
      .all<AdminEventRsvpRow>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function updateAdminEventRsvp(
  db: D1Database,
  rsvpId: number,
  patch: { attended?: number; status?: 'confirmed' | 'waitlist' | 'cancelled' }
): Promise<number | null> {
  const existing = await db
    .prepare('SELECT id, event_id, status FROM event_rsvps WHERE id = ? LIMIT 1')
    .bind(rsvpId)
    .first<{ id: number; event_id: number; status: string }>();

  if (!existing) return null;

  if (typeof patch.attended === 'number') {
    await db
      .prepare(`UPDATE event_rsvps SET attended = ?, updated_at = datetime('now') WHERE id = ?`)
      .bind(patch.attended ? 1 : 0, rsvpId)
      .run();
  }

  if (patch.status) {
    await db
      .prepare(`UPDATE event_rsvps SET status = ?, updated_at = datetime('now') WHERE id = ?`)
      .bind(patch.status, rsvpId)
      .run();

    if (existing.status === 'confirmed' && patch.status === 'cancelled') {
      await promoteNextWaitlist(db, existing.event_id);
    }
  }

  return existing.event_id;
}

export async function updateAdminProject(
  db: D1Database,
  projectId: number,
  patch: { is_active?: number; category?: 'official' | 'member'; topic?: ShowcaseTopicId }
): Promise<void> {
  if (typeof patch.is_active === 'number') {
    await db
      .prepare('UPDATE projects SET is_active = ? WHERE id = ?')
      .bind(patch.is_active ? 1 : 0, projectId)
      .run();
  }
  if (patch.category === 'official' || patch.category === 'member') {
    await db
      .prepare('UPDATE projects SET category = ? WHERE id = ?')
      .bind(patch.category, projectId)
      .run();
  }
  if (patch.topic && isValidShowcaseTopic(patch.topic)) {
    await db
      .prepare('UPDATE projects SET topic = ? WHERE id = ?')
      .bind(normalizeShowcaseTopic(patch.topic), projectId)
      .run();
  }
}

export async function deleteAdminProject(db: D1Database, projectId: number): Promise<void> {
  await db.prepare('DELETE FROM project_pages WHERE project_id = ?').bind(projectId).run().catch(() => {});
  await db.prepare('DELETE FROM project_upvotes WHERE project_id = ?').bind(projectId).run();
  await db.prepare('DELETE FROM projects WHERE id = ?').bind(projectId).run();
}

export interface MemberAttendedEvent {
  event_id: number;
  title: string;
  slug: string;
  event_date: string;
  location: string;
  event_format: 'offline' | 'online' | 'hybrid';
  ticket_code: string;
}

export async function getMemberAttendedEvents(
  db: D1Database,
  memberId: number
): Promise<MemberAttendedEvent[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT
           e.id AS event_id, e.title, e.slug, e.event_date, e.location,
           COALESCE(e.event_format, 'offline') AS event_format,
           r.ticket_code
         FROM event_rsvps r
         JOIN events e ON e.id = r.event_id
         WHERE r.member_id = ? AND r.attended = 1
         ORDER BY e.event_date DESC, r.id DESC`
      )
      .bind(memberId)
      .all<MemberAttendedEvent>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function getAdminEventCheckinCode(db: D1Database, eventId: number): Promise<string | null> {
  try {
    const row = await db
      .prepare('SELECT id, slug, checkin_code FROM events WHERE id = ? LIMIT 1')
      .bind(eventId)
      .first<{ id: number; slug: string; checkin_code: string | null }>();
    if (!row) return null;
    if (row.checkin_code && row.checkin_code.trim()) return row.checkin_code.trim();
    const generated = `${row.slug.replace(/[^a-z0-9]/g, '').slice(0, 6).toUpperCase() || 'MEETUP'}-${String(row.id).padStart(2, '0')}`;
    await db.prepare('UPDATE events SET checkin_code = ? WHERE id = ?').bind(generated, row.id).run();
    return generated;
  } catch {
    return null;
  }
}

export async function checkInMemberToEvent(
  db: D1Database,
  memberId: number,
  rawCode: string
): Promise<{
  ok: boolean;
  error?: string;
  eventId?: number;
  eventTitle?: string;
  eventSlug?: string;
  ticketCode?: string;
  alreadyCheckedIn?: boolean;
}> {
  const code = rawCode.trim().toUpperCase();
  if (!code || code.length < 3 || code.length > 32) {
    return { ok: false, error: 'Kode check-in tidak valid.' };
  }

  let eventRow: { id: number; title: string; slug: string; is_demo: number; rsvp_enabled: number } | null = null;
  try {
    eventRow = await db
      .prepare(
        `SELECT id, title, slug, COALESCE(is_demo, 0) AS is_demo, COALESCE(rsvp_enabled, 1) AS rsvp_enabled
         FROM events
         WHERE UPPER(TRIM(COALESCE(checkin_code, ''))) = ?
         LIMIT 1`
      )
      .bind(code)
      .first<{ id: number; title: string; slug: string; is_demo: number; rsvp_enabled: number }>();
  } catch {
    return { ok: false, error: 'Kolom check-in belum siap.' };
  }

  if (!eventRow) {
    return { ok: false, error: 'Kode check-in tidak ditemukan untuk meetup aktif mana pun.' };
  }

  if (Number(eventRow.is_demo) === 1) {
    return { ok: false, error: 'Event demo tidak mendukung check-in kehadiran.' };
  }

  const rsvp = await db
    .prepare('SELECT id, status, ticket_code, attended FROM event_rsvps WHERE event_id = ? AND member_id = ? LIMIT 1')
    .bind(eventRow.id, memberId)
    .first<{ id: number; status: string; ticket_code: string; attended: number }>();

  if (!rsvp || rsvp.status === 'cancelled') {
    const reserveAttempt = await reserveEventSeat(db, eventRow.id, memberId, 'Walk-in check-in');
    if (!reserveAttempt.ok) {
      return {
        ok: false,
        error: reserveAttempt.error || 'Silakan RSVP terlebih dahulu sebelum melakukan check-in.',
      };
    }
    if (reserveAttempt.assignedStatus !== 'confirmed') {
      return {
        ok: false,
        error: 'Kuota kursi sudah penuh (masuk waitlist), hubungi panitia untuk verifikasi check-in.',
      };
    }
    await db
      .prepare(`UPDATE event_rsvps SET attended = 1, updated_at = datetime('now') WHERE event_id = ? AND member_id = ?`)
      .bind(eventRow.id, memberId)
      .run();
    return {
      ok: true,
      eventId: eventRow.id,
      eventTitle: eventRow.title,
      eventSlug: eventRow.slug,
      ticketCode: reserveAttempt.event?.my_rsvp?.ticket_code,
      alreadyCheckedIn: false,
    };
  }

  if (rsvp.status !== 'confirmed') {
    return { ok: false, error: 'Status RSVP kamu masih waitlist — hubungi panitia di lokasi.' };
  }

  if (Number(rsvp.attended) === 1) {
    return {
      ok: true,
      eventId: eventRow.id,
      eventTitle: eventRow.title,
      eventSlug: eventRow.slug,
      ticketCode: rsvp.ticket_code,
      alreadyCheckedIn: true,
    };
  }

  await db
    .prepare(`UPDATE event_rsvps SET attended = 1, updated_at = datetime('now') WHERE id = ?`)
    .bind(rsvp.id)
    .run();

  return {
    ok: true,
    eventId: eventRow.id,
    eventTitle: eventRow.title,
    eventSlug: eventRow.slug,
    ticketCode: rsvp.ticket_code,
    alreadyCheckedIn: false,
  };
}

export interface CommunityPulse {
  memberCount: number;
  projectCount: number;
  totalUpvotes: number;
  publishedPagesCount: number;
  upcomingEventsCount: number;
  currentShiftLabel: string;
  shifts: Array<{ label: string; count: number; percent: number }>;
  topTopics: Array<{ id: ShowcaseTopicId; label: string; count: number }>;
  topStacks: Array<{ name: string; count: number }>;
}

export async function getCommunityPulse(db: D1Database): Promise<CommunityPulse> {
  const currentShift = getKarawangCodingShift();
  try {
    const [membersRes, projectsRes, upvotesRes, pagesRes, eventsRes] = await Promise.all([
      db.prepare('SELECT vibe FROM members').all<{ vibe: string | null }>().catch(() => ({ results: [] })),
      db
        .prepare(`SELECT COALESCE(topic, 'other') AS topic, tech_stack FROM projects WHERE is_active = 1`)
        .all<{ topic: string | null; tech_stack: string }>()
        .catch(() => ({ results: [] })),
      db.prepare('SELECT COUNT(*) AS total FROM project_upvotes').first<{ total: number }>().catch(() => ({ total: 0 })),
      db
        .prepare('SELECT COUNT(*) AS total FROM project_pages WHERE is_published = 1')
        .first<{ total: number }>()
        .catch(() => ({ total: 0 })),
      db
        .prepare(`SELECT COUNT(*) AS total FROM events WHERE status = 'upcoming'`)
        .first<{ total: number }>()
        .catch(() => ({ total: 0 })),
    ]);

    const memberRows = membersRes.results ?? [];
    const projectRows = projectsRes.results ?? [];
    const shiftBuckets = new Map<string, number>();

    for (const m of memberRows) {
      const raw = (m.vibe || '').trim();
      const label = raw ? raw : 'Auto WIB';
      shiftBuckets.set(label, (shiftBuckets.get(label) ?? 0) + 1);
    }

    const totalMembers = memberRows.length;
    const shifts = Array.from(shiftBuckets.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([label, count]) => ({
        label,
        count,
        percent: totalMembers > 0 ? Math.round((count / totalMembers) * 100) : 0,
      }));

    const topicCounts = new Map<ShowcaseTopicId, number>();
    const stackCounts = new Map<string, number>();

    for (const p of projectRows) {
      const topic = normalizeShowcaseTopic(p.topic);
      topicCounts.set(topic, (topicCounts.get(topic) ?? 0) + 1);

      for (const rawTag of (p.tech_stack || '').split(',')) {
        const cleanTag = rawTag.trim();
        if (!cleanTag || cleanTag.length > 24) continue;
        stackCounts.set(cleanTag, (stackCounts.get(cleanTag) ?? 0) + 1);
      }
    }

    const topTopics = SHOWCASE_TOPICS.map((t) => ({
      id: t.id,
      label: t.label,
      count: topicCounts.get(t.id) ?? 0,
    }))
      .filter((t) => t.count > 0)
      .sort((a, b) => b.count - a.count);

    const topStacks = Array.from(stackCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count }));

    return {
      memberCount: totalMembers,
      projectCount: projectRows.length,
      totalUpvotes: Number(upvotesRes?.total ?? 0),
      publishedPagesCount: Number(pagesRes?.total ?? 0),
      upcomingEventsCount: Number(eventsRes?.total ?? 0),
      currentShiftLabel: currentShift.code,
      shifts,
      topTopics,
      topStacks,
    };
  } catch {
    return {
      memberCount: 0,
      projectCount: 0,
      totalUpvotes: 0,
      publishedPagesCount: 0,
      upcomingEventsCount: 0,
      currentShiftLabel: currentShift.code,
      shifts: [],
      topTopics: [],
      topStacks: [],
    };
  }
}

export async function setMemberAdminRole(
  db: D1Database,
  memberId: number,
  isAdmin: boolean
): Promise<void> {
  await db
    .prepare(`UPDATE members SET is_admin = ?, updated_at = datetime('now') WHERE id = ?`)
    .bind(isAdmin ? 1 : 0, memberId)
    .run();
}

export async function getProjectFeedback(
  db: D1Database,
  projectId: number,
  limit: number = 40
): Promise<ProjectFeedbackItem[]> {
  try {
    const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
    const { results } = await db
      .prepare(
        `SELECT
           f.id, f.project_id, f.member_id, f.tag, f.message, f.created_at,
           m.username, m.name, m.avatar_url
         FROM project_feedback f
         JOIN members m ON m.id = f.member_id
         WHERE f.project_id = ?
         ORDER BY f.id DESC
         LIMIT ?`
      )
      .bind(projectId, safeLimit)
      .all<ProjectFeedbackItem>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function addProjectFeedback(
  db: D1Database,
  input: {
    projectId: number;
    memberId: number;
    tag: ProjectFeedbackTag;
    message: string;
  }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO project_feedback (project_id, member_id, tag, message)
       VALUES (?, ?, ?, ?)`
    )
    .bind(input.projectId, input.memberId, input.tag, input.message)
    .run();
}

export async function deleteProjectFeedback(
  db: D1Database,
  feedbackId: number,
  memberId: number,
  isAdmin: boolean
): Promise<boolean> {
  if (isAdmin) {
    const res = await db
      .prepare('DELETE FROM project_feedback WHERE id = ?')
      .bind(feedbackId)
      .run();
    return Boolean(res.meta?.changes && res.meta.changes > 0);
  }
  const res = await db
    .prepare('DELETE FROM project_feedback WHERE id = ? AND member_id = ?')
    .bind(feedbackId, memberId)
    .run();
  return Boolean(res.meta?.changes && res.meta.changes > 0);
}

export async function getRecentDevlogs(
  db: D1Database,
  options?: { memberId?: number; limit?: number }
): Promise<DevlogItem[]> {
  try {
    const safeLimit = Math.max(1, Math.min(80, Math.floor(options?.limit ?? 40)));
    const whereSql = options?.memberId ? 'WHERE d.member_id = ?' : '';
    const stmt = db.prepare(
      `SELECT
         d.id, d.member_id, d.project_id, d.mood, d.location, d.content, d.created_at,
         m.username, m.name, m.avatar_url,
         p.name AS project_name, p.slug AS project_slug, pp.slug AS landing_slug
       FROM devlogs d
       JOIN members m ON m.id = d.member_id
       LEFT JOIN projects p ON p.id = d.project_id AND p.is_active = 1
       LEFT JOIN project_pages pp ON pp.project_id = p.id AND pp.is_published = 1
       ${whereSql}
       ORDER BY d.id DESC
       LIMIT ?`
    );
    const { results } = options?.memberId
      ? await stmt.bind(options.memberId, safeLimit).all<DevlogItem>()
      : await stmt.bind(safeLimit).all<DevlogItem>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function createDevlog(
  db: D1Database,
  input: {
    memberId: number;
    projectId: number | null;
    mood: DevlogMood;
    location: string | null;
    content: string;
  }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO devlogs (member_id, project_id, mood, location, content)
       VALUES (?, ?, ?, ?, ?)`
    )
    .bind(input.memberId, input.projectId, input.mood, input.location, input.content)
    .run();
}

export async function deleteDevlog(
  db: D1Database,
  devlogId: number,
  memberId: number,
  isAdmin: boolean
): Promise<boolean> {
  if (isAdmin) {
    const res = await db.prepare('DELETE FROM devlogs WHERE id = ?').bind(devlogId).run();
    return Boolean(res.meta?.changes && res.meta.changes > 0);
  }
  const res = await db
    .prepare('DELETE FROM devlogs WHERE id = ? AND member_id = ?')
    .bind(devlogId, memberId)
    .run();
  return Boolean(res.meta?.changes && res.meta.changes > 0);
}

export async function setMemberCommunityBadges(
  db: D1Database,
  memberId: number,
  badgesCsv: string
): Promise<void> {
  await db
    .prepare(`UPDATE members SET community_badges = ?, updated_at = datetime('now') WHERE id = ?`)
    .bind(badgesCsv, memberId)
    .run();
}

export function parseReleaseHighlights(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*•]\s*/, '').trim())
    .filter((line) => line.length > 0)
    .slice(0, 12);
}

export async function getPublishedWebReleases(
  db: D1Database,
  limit: number = 30
): Promise<WebReleaseItem[]> {
  try {
    const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
    const { results } = await db
      .prepare(
        `SELECT id, version, title, summary, highlights, category, cta_label, cta_url, status, source_commit, published_at, discord_announced_at, created_at, updated_at
         FROM web_releases
         WHERE status = 'published'
         ORDER BY COALESCE(published_at, created_at) DESC, id DESC
         LIMIT ?`
      )
      .bind(safeLimit)
      .all<WebReleaseItem>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function getLatestPublishedWebRelease(db: D1Database): Promise<WebReleaseItem | null> {
  const rows = await getPublishedWebReleases(db, 1);
  return rows[0] ?? null;
}

export async function getQueuedWebReleases(db: D1Database): Promise<WebReleaseItem[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT id, version, title, summary, highlights, category, cta_label, cta_url, status, source_commit, published_at, discord_announced_at, created_at, updated_at
         FROM web_releases
         WHERE status = 'queued'
         ORDER BY id ASC`
      )
      .all<WebReleaseItem>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function getWebReleaseById(
  db: D1Database,
  id: number
): Promise<WebReleaseItem | null> {
  try {
    const row = await db
      .prepare(
        `SELECT id, version, title, summary, highlights, category, cta_label, cta_url, status, source_commit, published_at, discord_announced_at, created_at, updated_at
         FROM web_releases
         WHERE id = ?
         LIMIT 1`
      )
      .bind(id)
      .first<WebReleaseItem>();
    return row ?? null;
  } catch {
    return null;
  }
}

export async function hasWebReleaseForCommitOrVersion(
  db: D1Database,
  sourceCommit: string | null,
  version: string
): Promise<boolean> {
  try {
    if (sourceCommit) {
      const byCommit = await db
        .prepare('SELECT id FROM web_releases WHERE source_commit = ? OR version = ? LIMIT 1')
        .bind(sourceCommit, version)
        .first<{ id: number }>();
      return Boolean(byCommit);
    }
    const byVersion = await db
      .prepare('SELECT id FROM web_releases WHERE version = ? LIMIT 1')
      .bind(version)
      .first<{ id: number }>();
    return Boolean(byVersion);
  } catch {
    return false;
  }
}

export async function markWebReleasesPublished(
  db: D1Database,
  ids: number[],
  announcedToDiscord: boolean
): Promise<void> {
  if (ids.length === 0) return;
  for (const id of ids) {
    await db
      .prepare(
        `UPDATE web_releases
         SET status = 'published',
             published_at = COALESCE(published_at, datetime('now')),
             discord_announced_at = CASE WHEN ? = 1 THEN datetime('now') ELSE discord_announced_at END,
             updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(announcedToDiscord ? 1 : 0, id)
      .run();
  }
}

export async function saveAdminWebRelease(
  db: D1Database,
  input: AdminWebReleaseInput
): Promise<number> {
  const publishedSql = input.status === 'published' ? `COALESCE(published_at, datetime('now'))` : `NULL`;

  if (input.id) {
    await db
      .prepare(
        `UPDATE web_releases
         SET version = ?,
             title = ?,
             summary = ?,
             highlights = ?,
             category = ?,
             cta_label = ?,
             cta_url = ?,
             status = ?,
             published_at = CASE WHEN ? = 'published' THEN COALESCE(published_at, datetime('now')) ELSE NULL END,
             updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(
        input.version,
        input.title,
        input.summary,
        input.highlights,
        input.category,
        input.ctaLabel,
        input.ctaUrl,
        input.status,
        input.status,
        input.id
      )
      .run();
    return input.id;
  }

  const res = await db
    .prepare(
      `INSERT INTO web_releases (
         version, title, summary, highlights, category, cta_label, cta_url, status, source_commit, published_at
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ${publishedSql})`
    )
    .bind(
      input.version,
      input.title,
      input.summary,
      input.highlights,
      input.category,
      input.ctaLabel,
      input.ctaUrl,
      input.status,
      input.sourceCommit ?? null
    )
    .run();

  return Number(res.meta?.last_row_id ?? 0);
}

export async function deleteAdminWebRelease(db: D1Database, id: number): Promise<void> {
  await db.prepare('DELETE FROM web_releases WHERE id = ?').bind(id).run();
}

export async function getPublicJobs(db: D1Database): Promise<CommunityJobItem[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT
           j.id, j.posted_by_member_id, m.username AS posted_by_username,
           j.title, j.company_name, j.job_type, j.work_mode, j.location,
           j.salary_range, j.tech_stack, j.description, j.apply_url,
           j.status, j.expires_at, j.created_at
         FROM community_jobs j
         LEFT JOIN members m ON m.id = j.posted_by_member_id
         WHERE j.status = 'approved' AND datetime(j.expires_at) > datetime('now')
         ORDER BY j.id DESC`
      )
      .all<CommunityJobItem>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function getAdminJobs(db: D1Database): Promise<CommunityJobItem[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT
           j.id, j.posted_by_member_id, m.username AS posted_by_username,
           j.title, j.company_name, j.job_type, j.work_mode, j.location,
           j.salary_range, j.tech_stack, j.description, j.apply_url,
           j.status, j.expires_at, j.created_at
         FROM community_jobs j
         LEFT JOIN members m ON m.id = j.posted_by_member_id
         ORDER BY CASE WHEN j.status = 'pending' THEN 0 WHEN j.status = 'approved' THEN 1 ELSE 2 END, j.id DESC`
      )
      .all<CommunityJobItem>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function createCommunityJob(
  db: D1Database,
  input: {
    postedByMemberId: number;
    title: string;
    companyName: string;
    jobType: JobType;
    workMode: WorkMode;
    location: string;
    salaryRange: string | null;
    techStack: string | null;
    description: string;
    applyUrl: string;
    status: JobStatus;
  }
): Promise<number> {
  const res = await db
    .prepare(
      `INSERT INTO community_jobs (
         posted_by_member_id, title, company_name, job_type, work_mode,
         location, salary_range, tech_stack, description, apply_url, status
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      input.postedByMemberId,
      input.title,
      input.companyName,
      input.jobType,
      input.workMode,
      input.location,
      input.salaryRange,
      input.techStack,
      input.description,
      input.applyUrl,
      input.status
    )
    .run();
  return Number(res.meta?.last_row_id ?? 0);
}

export async function getCommunityJobById(
  db: D1Database,
  jobId: number
): Promise<CommunityJobItem | null> {
  try {
    const row = await db
      .prepare(
        `SELECT
           j.id, j.posted_by_member_id, m.username AS posted_by_username,
           j.title, j.company_name, j.job_type, j.work_mode, j.location,
           j.salary_range, j.tech_stack, j.description, j.apply_url,
           j.status, j.expires_at, j.created_at
         FROM community_jobs j
         LEFT JOIN members m ON m.id = j.posted_by_member_id
         WHERE j.id = ?
         LIMIT 1`
      )
      .bind(jobId)
      .first<CommunityJobItem>();
    return row ?? null;
  } catch {
    return null;
  }
}

export async function updateCommunityJobStatus(
  db: D1Database,
  jobId: number,
  status: JobStatus
): Promise<void> {
  await db
    .prepare('UPDATE community_jobs SET status = ? WHERE id = ?')
    .bind(status, jobId)
    .run();
}

export async function deleteCommunityJob(db: D1Database, jobId: number): Promise<void> {
  await db.prepare('DELETE FROM community_jobs WHERE id = ?').bind(jobId).run();
}
