import type { APIRoute } from 'astro';
import { getSessionUser } from '../../lib/auth';

export const GET: APIRoute = async ({ locals, cookies, redirect }) => {
  const env = locals.runtime?.env;
  const user = await getSessionUser(cookies, env?.SESSION_SECRET);

  if (!user) {
    return redirect('/api/auth/login?next=/go/discord', 302);
  }

  const inviteUrl = env?.DISCORD_INVITE_URL?.trim();
  if (!inviteUrl || !/^https:\/\/discord\.(gg|com)\//i.test(inviteUrl)) {
    return new Response('Link undangan Discord member belum dikonfigurasi oleh admin.', {
      status: 503,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: inviteUrl,
      'Cache-Control': 'private, no-store',
    },
  });
};
