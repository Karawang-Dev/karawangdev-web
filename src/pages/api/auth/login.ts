import type { APIRoute } from 'astro';
import { setOAuthNextCookie, setOAuthStateCookie, setReferralCookie } from '../../../lib/auth';

export const GET: APIRoute = async ({ locals, cookies, url, redirect }) => {
  const clientId = locals.runtime?.env?.GITHUB_CLIENT_ID;
  if (!clientId) {
    return new Response('GITHUB_CLIENT_ID is not configured.', { status: 500 });
  }

  const state = crypto.randomUUID();
  const isProd = url.protocol === 'https:';
  setOAuthStateCookie(cookies, state, isProd);
  const nextPath = url.searchParams.get('next');
  if (nextPath) {
    setOAuthNextCookie(cookies, nextPath, isProd);
  }
  const refParam = url.searchParams.get('ref');
  if (refParam) {
    setReferralCookie(cookies, refParam, isProd);
  }

  const redirectUri = `${url.origin}/api/auth/callback`;
  const githubAuthUrl = new URL('https://github.com/login/oauth/authorize');
  githubAuthUrl.searchParams.set('client_id', clientId);
  githubAuthUrl.searchParams.set('redirect_uri', redirectUri);
  githubAuthUrl.searchParams.set('scope', 'read:user');
  githubAuthUrl.searchParams.set('state', state);

  return redirect(githubAuthUrl.toString(), 302);
};
