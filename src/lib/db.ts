import { computeBuilderScore } from './member';

export interface EventItem {
  id: number;
  title: string;
  slug: string;
  description: string;
  event_date: string;
  location: string;
  registration_url: string | null;
  status: string;
  partner_id: number | null;
  partner_name: string | null;
  partner_slug: string | null;
  partner_logo_url: string | null;
  partner_website_url: string | null;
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
  tech_stack: string | null;
  is_active: number;
  category: string;
  author_username: string | null;
  author_avatar: string | null;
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
  role: string | null;
  skills: string | null;
  created_at: string;
  project_count: number;
  upvotes_received: number;
  upvotes_given: number;
  score: number;
  builder_rank: number;
}

export interface CreateMemberProjectInput {
  name: string;
  description: string;
  repoUrl: string;
  techStack: string | null;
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
  role: string | null;
  skills: string | null;
  website_url: string | null;
  featured_repos: string | null;
  created_at: string;
}

export interface UpdateMemberProfileInput {
  role: string | null;
  zone: string | null;
  bio: string | null;
  skills: string | null;
  websiteUrl: string | null;
  featuredReposJson: string | null;
}

export async function getMemberCount(db: D1Database): Promise<number> {
  try {
    const row = await db.prepare('SELECT COUNT(*) as total FROM members').first<{ total: number }>();
    return row?.total ?? 0;
  } catch {
    return 0;
  }
}

export async function upsertMember(db: D1Database, input: GitHubUserInput): Promise<number> {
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
    .prepare('SELECT id FROM members WHERE github_id = ?')
    .bind(input.githubId)
    .first<{ id: number }>();

  return row?.id ?? 0;
}

export async function getMemberByUsername(db: D1Database, username: string): Promise<MemberProfile | null> {
  try {
    return await db
      .prepare(
        `SELECT id, github_id, username, name, avatar_url, bio, zone, role, skills, website_url, featured_repos, created_at
         FROM members
         WHERE LOWER(username) = LOWER(?)
         LIMIT 1`
      )
      .bind(username)
      .first<MemberProfile>();
  } catch {
    return null;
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
       SET role = ?, zone = ?, bio = ?, skills = ?, website_url = ?, featured_repos = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
    .bind(
      input.role,
      input.zone,
      input.bio,
      input.skills,
      input.websiteUrl,
      input.featuredReposJson,
      memberId
    )
    .run();
}

export async function getProjectsByAuthor(db: D1Database, username: string): Promise<ProjectItem[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT id, name, slug, description, repo_url, tech_stack, is_active, category, author_username, author_avatar
         FROM projects
         WHERE is_active = 1 AND LOWER(author_username) = LOWER(?)
         ORDER BY id DESC`
      )
      .bind(username)
      .all<ProjectItem>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function getEvents(db: D1Database): Promise<EventItem[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT
           e.id, e.title, e.slug, e.description, e.event_date, e.location, e.registration_url, e.status,
           e.partner_id,
           cp.name AS partner_name,
           cp.slug AS partner_slug,
           cp.logo_url AS partner_logo_url,
           cp.website_url AS partner_website_url
         FROM events e
         LEFT JOIN community_partners cp ON cp.id = e.partner_id
         ORDER BY
           CASE WHEN e.status = 'upcoming' THEN 0 ELSE 1 END,
           e.event_date ASC`
      )
      .all<EventItem>();
    return results ?? [];
  } catch {
    return [];
  }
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
        `SELECT id, name, slug, description, repo_url, tech_stack, is_active, category, author_username, author_avatar
         FROM projects
         WHERE is_active = 1 AND category = ?
         ORDER BY id DESC`
      )
      .bind(category)
      .all<ProjectItem>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function createMemberProject(db: D1Database, input: CreateMemberProjectInput): Promise<void> {
  const baseSlug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const slug = `${baseSlug || 'project'}-${Date.now().toString(36)}`;

  await db
    .prepare(
      `INSERT INTO projects (name, slug, description, repo_url, tech_stack, is_active, category, author_username, author_avatar)
       VALUES (?, ?, ?, ?, ?, 1, 'member', ?, ?)`
    )
    .bind(
      input.name,
      slug,
      input.description,
      input.repoUrl,
      input.techStack,
      input.authorUsername,
      input.authorAvatar
    )
    .run();
}

export async function getRankedMemberProjects(
  db: D1Database,
  voterKey: string = ''
): Promise<RankedProjectItem[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT
           p.id, p.name, p.slug, p.description, p.repo_url, p.tech_stack,
           p.is_active, p.category, p.author_username, p.author_avatar,
           COUNT(u.id) as upvotes,
           MAX(CASE WHEN ? != '' AND u.voter_key = ? THEN 1 ELSE 0 END) as voted_flag
         FROM projects p
         LEFT JOIN project_upvotes u ON u.project_id = p.id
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
      tech_stack: row.tech_stack,
      is_active: row.is_active,
      category: row.category,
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
           )
         SELECT
           m.id, m.username, m.name, m.avatar_url, m.bio,
           m.zone, m.role, m.skills, m.created_at,
           COALESCE(pc.project_count, 0) AS project_count,
           COALESCE(rv.upvotes_received, 0) AS upvotes_received,
           COALESCE(gv.upvotes_given, 0) AS upvotes_given
         FROM members m
         LEFT JOIN proj_counts pc ON pc.uname = LOWER(m.username)
         LEFT JOIN recv_votes rv ON rv.uname = LOWER(m.username)
         LEFT JOIN given_votes gv ON gv.uname = LOWER(m.username)`
      )
      .all<{
        id: number;
        username: string;
        name: string | null;
        avatar_url: string | null;
        bio: string | null;
        zone: string | null;
        role: string | null;
        skills: string | null;
        created_at: string;
        project_count: number;
        upvotes_received: number;
        upvotes_given: number;
      }>();

    const scored = (results ?? []).map((row) => {
      const projectCount = Number(row.project_count ?? 0);
      const upvotesReceived = Number(row.upvotes_received ?? 0);
      const upvotesGiven = Number(row.upvotes_given ?? 0);
      const hasCompleteProfile = Boolean(
        row.role?.trim() && row.zone?.trim() && row.skills?.trim() && row.bio?.trim()
      );
      const breakdown = computeBuilderScore({
        projectCount,
        upvotesReceived,
        upvotesGiven,
        hasCompleteProfile,
      });
      return {
        id: row.id,
        username: row.username,
        name: row.name,
        avatar_url: row.avatar_url,
        bio: row.bio,
        zone: row.zone,
        role: row.role,
        skills: row.skills,
        created_at: row.created_at,
        project_count: projectCount,
        upvotes_received: upvotesReceived,
        upvotes_given: upvotesGiven,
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
