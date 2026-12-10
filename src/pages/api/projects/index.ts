import type { APIRoute } from 'astro';
import { getSessionUser } from '../../../lib/auth';
import { createMemberProject } from '../../../lib/db';
import { notifyDiscordNewProject, scheduleDiscordTask } from '../../../lib/discord';
import { checkAndSyncMilestones } from '../../../lib/milestones';
import { inferShowcaseTopic, isValidShowcaseTopic, normalizeShowcaseTopic } from '../../../lib/showcase';

export const POST: APIRoute = async ({ request, locals, cookies, redirect }) => {
  const env = locals.runtime?.env;
  if (!env?.DB || !env?.SESSION_SECRET) {
    return new Response('Server environment is not configured.', { status: 500 });
  }

  const user = await getSessionUser(cookies, env.SESSION_SECRET);
  if (!user) {
    return new Response('Unauthorized. Please login with GitHub first.', { status: 401 });
  }

  const formData = await request.formData();
  const name = String(formData.get('name') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const repoUrl = String(formData.get('repo_url') ?? '').trim();
  const rawLiveUrl = String(formData.get('live_url') ?? '').trim();
  const rawRedirectTo = String(formData.get('redirect_to') ?? '').trim();
  const redirectTarget =
    rawRedirectTo.startsWith('/') && !rawRedirectTo.startsWith('//') ? rawRedirectTo : '/showcase';
  const techStack = String(formData.get('tech_stack') ?? '').trim();
  const rawTopic = String(formData.get('topic') ?? '').trim().toLowerCase();
  const topic = isValidShowcaseTopic(rawTopic)
    ? normalizeShowcaseTopic(rawTopic)
    : inferShowcaseTopic({ name, description, techStack });

  if (!name || !description || !repoUrl) {
    return new Response('Name, description, and repository URL are required.', { status: 400 });
  }

  if (!repoUrl.startsWith('https://')) {
    return new Response('Repository URL must start with https://', { status: 400 });
  }

  let liveUrl: string | null = null;
  if (rawLiveUrl) {
    if (!rawLiveUrl.startsWith('https://')) {
      return new Response('Live Demo URL must start with https://', { status: 400 });
    }
    liveUrl = rawLiveUrl;
  }

  try {
    const existingProject = await env.DB.prepare(
      'SELECT id FROM projects WHERE LOWER(repo_url) = LOWER(?) AND is_active = 1 LIMIT 1'
    )
      .bind(repoUrl)
      .first<{ id: number }>();

    if (existingProject) {
      return redirect(redirectTarget, 303);
    }

    const savedTopic = await createMemberProject(env.DB, {
      name,
      description,
      repoUrl,
      liveUrl,
      techStack: techStack || null,
      topic,
      authorUsername: user.username,
      authorAvatar: user.avatarUrl,
    });

    scheduleDiscordTask(
      locals,
      notifyDiscordNewProject(env, {
        name,
        description,
        repoUrl,
        techStack: techStack || null,
        topic: savedTopic,
        authorUsername: user.username,
        authorAvatar: user.avatarUrl,
      })
    );
    scheduleDiscordTask(locals, checkAndSyncMilestones(env.DB, env));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database error';
    return new Response(`Gagal menyimpan project: ${message}`, { status: 500 });
  }

  return redirect(redirectTarget, 303);
};
