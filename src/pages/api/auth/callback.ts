import type { APIRoute } from 'astro';
import {
  consumeOAuthNextCookie,
  consumeOAuthStateCookie,
  setSessionCookie,
  signSession,
} from '../../../lib/auth';
import { upsertMemberWithStatus } from '../../../lib/db';
import { notifyDiscordNewMember, scheduleDiscordTask } from '../../../lib/discord';
import { checkAndSyncMilestones } from '../../../lib/milestones';

interface GitHubTokenResponse {
  access_token?: string;
  error?: string;
}

interface GitHubUserResponse {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string | null;
  bio: string | null;
}

export const GET: APIRoute = async ({ locals, cookies, url, redirect }) => {
  const env = locals.runtime?.env;
  if (!env?.GITHUB_CLIENT_ID || !env?.GITHUB_CLIENT_SECRET || !env?.SESSION_SECRET || !env?.DB) {
    return new Response('Server environment is not fully configured.', { status: 500 });
  }

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const savedState = consumeOAuthStateCookie(cookies);

  if (!code || !state || !savedState || state !== savedState) {
    return new Response('Invalid OAuth state or missing authorization code.', { status: 400 });
  }

  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${url.origin}/api/auth/callback`,
    }),
  });

  if (!tokenRes.ok) {
    return new Response('Failed to exchange GitHub authorization code.', { status: 502 });
  }

  const tokenData = (await tokenRes.json()) as GitHubTokenResponse;
  if (!tokenData.access_token) {
    return new Response('GitHub access token missing.', { status: 400 });
  }

  const userRes = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'KarawangDev-Portal',
    },
  });

  if (!userRes.ok) {
    return new Response('Failed to fetch GitHub user profile.', { status: 502 });
  }

  const ghUser = (await userRes.json()) as GitHubUserResponse;

  const { id: memberId, isNew } = await upsertMemberWithStatus(env.DB, {
    githubId: ghUser.id,
    username: ghUser.login,
    name: ghUser.name,
    avatarUrl: ghUser.avatar_url,
    bio: ghUser.bio,
  });

  if (isNew) {
    scheduleDiscordTask(
      locals,
      notifyDiscordNewMember(env, {
        memberId,
        username: ghUser.login,
        name: ghUser.name,
        avatarUrl: ghUser.avatar_url,
        bio: ghUser.bio,
      })
    );
    scheduleDiscordTask(locals, checkAndSyncMilestones(env.DB, env));
  }

  const sessionToken = await signSession(
    {
      id: memberId,
      githubId: ghUser.id,
      username: ghUser.login,
      name: ghUser.name,
      avatarUrl: ghUser.avatar_url,
    },
    env.SESSION_SECRET
  );

  setSessionCookie(cookies, sessionToken, url.protocol === 'https:');
  const nextPath = consumeOAuthNextCookie(cookies);
  const safeNext =
    nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : null;

  if (isNew) {
    const onboardingUrl = safeNext
      ? `/onboarding?next=${encodeURIComponent(safeNext)}`
      : '/onboarding';
    return redirect(onboardingUrl, 302);
  }

  return redirect(safeNext || '/', 302);
};
