import type { APIRoute } from 'astro';
import { sanitizeReferralUsername, setReferralCookie } from '../../lib/auth';
import { getMemberByUsername } from '../../lib/db';

export const GET: APIRoute = async ({ params, locals, cookies, url, redirect }) => {
  const rawUsername = params.username;
  const sanitized = sanitizeReferralUsername(rawUsername);
  if (!sanitized) {
    return redirect('/', 302);
  }

  const db = locals.runtime?.env?.DB;
  let canonicalUsername = sanitized;
  if (db) {
    const member = await getMemberByUsername(db, sanitized);
    if (member) {
      canonicalUsername = member.username;
    }
  }

  setReferralCookie(cookies, canonicalUsername, url.protocol === 'https:');
  return redirect(`/?ref=${encodeURIComponent(canonicalUsername)}`, 302);
};
