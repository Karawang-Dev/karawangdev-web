import type { APIRoute } from 'astro';
import { getSessionUser } from '../../lib/auth';
import { getMemberByUsername, updateMemberProfile } from '../../lib/db';
import { isValidAffiliation, type FeaturedRepo } from '../../lib/member';

interface ProfileUpdateBody {
  role?: unknown;
  zone?: unknown;
  affiliation?: unknown;
  bio?: unknown;
  skills?: unknown;
  website_url?: unknown;
  featured_repos?: unknown;
}

function cleanText(val: unknown, maxLen: number): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : null;
}

function cleanWebsite(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;
  return trimmed.slice(0, 200);
}

function sanitizeFeaturedRepos(val: unknown): string | null {
  if (val === undefined) return null;
  if (!Array.isArray(val)) return '[]';

  const cleaned: FeaturedRepo[] = [];
  const seen = new Set<string>();

  for (const item of val) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
    const repoUrl = typeof raw.repo_url === 'string' ? raw.repo_url.trim() : '';
    if (!name || !repoUrl.startsWith('https://') || seen.has(repoUrl)) continue;
    seen.add(repoUrl);

    cleaned.push({
      name,
      description: typeof raw.description === 'string' ? raw.description.trim().slice(0, 240) : '',
      repo_url: repoUrl,
      tech_stack: typeof raw.tech_stack === 'string' ? raw.tech_stack.trim().slice(0, 120) : '',
      stars: typeof raw.stars === 'number' ? raw.stars : undefined,
    });

    if (cleaned.length >= 12) break;
  }

  return JSON.stringify(cleaned);
}

export const POST: APIRoute = async ({ request, locals, cookies }) => {
  const env = locals.runtime?.env;
  if (!env?.DB || !env?.SESSION_SECRET) {
    return new Response(JSON.stringify({ error: 'Server belum dikonfigurasi.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const user = await getSessionUser(cookies, env.SESSION_SECRET);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Silakan login dengan GitHub terlebih dahulu.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: ProfileUpdateBody;
  try {
    body = (await request.json()) as ProfileUpdateBody;
  } catch {
    return new Response(JSON.stringify({ error: 'Payload JSON tidak valid.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const member = await getMemberByUsername(env.DB, user.username);
  if (!member) {
    return new Response(JSON.stringify({ error: 'Member tidak ditemukan.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const rawWebsite = typeof body.website_url === 'string' ? body.website_url.trim() : '';
  if (rawWebsite && !/^https?:\/\//i.test(rawWebsite)) {
    return new Response(
      JSON.stringify({ error: 'URL website harus diawali dengan https:// atau http://' }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  let nextAffiliation = member.affiliation;
  if (body.affiliation !== undefined) {
    if (body.affiliation === null || body.affiliation === '') {
      nextAffiliation = null;
    } else if (isValidAffiliation(body.affiliation)) {
      nextAffiliation = body.affiliation;
    } else {
      return new Response(JSON.stringify({ error: 'Pilihan status keterhubungan Karawang tidak valid.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  const featuredReposJson =
    body.featured_repos !== undefined ? sanitizeFeaturedRepos(body.featured_repos) : member.featured_repos;

  const nextWebsiteUrl =
    body.website_url !== undefined ? cleanWebsite(rawWebsite) : member.website_url;

  try {
    await updateMemberProfile(env.DB, member.id, {
      role: body.role !== undefined ? cleanText(body.role, 60) : member.role,
      zone: body.zone !== undefined ? cleanText(body.zone, 48) : member.zone,
      affiliation: nextAffiliation,
      bio: body.bio !== undefined ? cleanText(body.bio, 220) : member.bio,
      skills: body.skills !== undefined ? cleanText(body.skills, 140) : member.skills,
      websiteUrl: nextWebsiteUrl,
      featuredReposJson,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database error';
    return new Response(JSON.stringify({ error: `Gagal menyimpan profil: ${message}` }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
