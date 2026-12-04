export interface EventItem {
  id: number;
  title: string;
  slug: string;
  description: string;
  event_date: string;
  location: string;
  registration_url: string | null;
  status: string;
}

export interface ProjectItem {
  id: number;
  name: string;
  slug: string;
  description: string;
  repo_url: string;
  tech_stack: string | null;
  is_active: number;
}

export interface GitHubUserInput {
  githubId: number;
  username: string;
  name: string | null;
  avatarUrl: string | null;
  bio: string | null;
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
         name = excluded.name,
         avatar_url = excluded.avatar_url,
         bio = excluded.bio,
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

export async function getEvents(db: D1Database): Promise<EventItem[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT id, title, slug, description, event_date, location, registration_url, status
         FROM events
         ORDER BY
           CASE WHEN status = 'upcoming' THEN 0 ELSE 1 END,
           event_date ASC`
      )
      .all<EventItem>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function getActiveProjects(db: D1Database): Promise<ProjectItem[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT id, name, slug, description, repo_url, tech_stack, is_active
         FROM projects
         WHERE is_active = 1
         ORDER BY id ASC`
      )
      .all<ProjectItem>();
    return results ?? [];
  } catch {
    return [];
  }
}
