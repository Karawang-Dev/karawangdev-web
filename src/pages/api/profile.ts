import type { APIRoute } from 'astro';
import { getSessionUser } from '../../lib/auth';
import { getMemberByUsername, updateMemberProfile } from '../../lib/db';
import {
  cleanLinkedInUrl,
  cleanPortfolioUrl,
  cleanSocialHandleUrl,
  isValidAffiliation,
  isValidAvailability,
} from '../../lib/member';

interface ProfileUpdateBody {
  role?: unknown;
  zone?: unknown;
  affiliation?: unknown;
  availability?: unknown;
  bio?: unknown;
  skills?: unknown;
  website_url?: unknown;
  linkedin_url?: unknown;
  x_url?: unknown;
  instagram_url?: unknown;
  vibe?: unknown;
}

function cleanText(val: unknown, maxLen: number): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : null;
}

function jsonError(error: string, status: number): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const POST: APIRoute = async ({ request, locals, cookies }) => {
  const env = locals.runtime?.env;
  if (!env?.DB || !env?.SESSION_SECRET) {
    return jsonError('Server belum dikonfigurasi.', 500);
  }

  const user = await getSessionUser(cookies, env.SESSION_SECRET);
  if (!user) {
    return jsonError('Silakan login dengan GitHub terlebih dahulu.', 401);
  }

  let body: ProfileUpdateBody;
  try {
    body = (await request.json()) as ProfileUpdateBody;
  } catch {
    return jsonError('Payload JSON tidak valid.', 400);
  }

  const member = await getMemberByUsername(env.DB, user.username);
  if (!member) {
    return jsonError('Member tidak ditemukan.', 404);
  }

  let nextWebsiteUrl = member.website_url;
  if (body.website_url !== undefined) {
    const check = cleanPortfolioUrl(body.website_url);
    if (!check.ok) return jsonError(check.error, 400);
    nextWebsiteUrl = check.value;
  }

  let nextLinkedInUrl = member.linkedin_url;
  if (body.linkedin_url !== undefined) {
    const check = cleanLinkedInUrl(body.linkedin_url);
    if (!check.ok) return jsonError(check.error, 400);
    nextLinkedInUrl = check.value;
  }

  let nextXUrl = member.x_url;
  if (body.x_url !== undefined) {
    const check = cleanSocialHandleUrl(body.x_url, 'x');
    if (!check.ok) return jsonError(check.error, 400);
    nextXUrl = check.value;
  }

  let nextInstagramUrl = member.instagram_url;
  if (body.instagram_url !== undefined) {
    const check = cleanSocialHandleUrl(body.instagram_url, 'instagram');
    if (!check.ok) return jsonError(check.error, 400);
    nextInstagramUrl = check.value;
  }

  let nextAffiliation = member.affiliation;
  if (body.affiliation !== undefined) {
    if (body.affiliation === null || body.affiliation === '') {
      nextAffiliation = null;
    } else if (isValidAffiliation(body.affiliation)) {
      nextAffiliation = body.affiliation;
    } else {
      return jsonError('Pilihan status keterhubungan Karawang tidak valid.', 400);
    }
  }

  let nextAvailability = member.availability || '';
  if (body.availability !== undefined) {
    if (body.availability === null || body.availability === '') {
      nextAvailability = '';
    } else if (isValidAvailability(body.availability)) {
      nextAvailability = body.availability;
    } else {
      return jsonError('Pilihan status ketersediaan (availability) tidak valid.', 400);
    }
  }

  try {
    await updateMemberProfile(env.DB, member.id, {
      role: body.role !== undefined ? cleanText(body.role, 60) : member.role,
      zone: body.zone !== undefined ? cleanText(body.zone, 48) : member.zone,
      affiliation: nextAffiliation,
      availability: nextAvailability,
      bio: body.bio !== undefined ? cleanText(body.bio, 220) : member.bio,
      skills: body.skills !== undefined ? cleanText(body.skills, 140) : member.skills,
      websiteUrl: nextWebsiteUrl,
      linkedinUrl: nextLinkedInUrl,
      xUrl: nextXUrl,
      instagramUrl: nextInstagramUrl,
      vibe: body.vibe !== undefined ? cleanText(body.vibe, 40) : member.vibe,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database error';
    return jsonError(`Gagal menyimpan profil: ${message}`, 500);
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
