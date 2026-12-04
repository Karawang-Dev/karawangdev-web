import type { APIRoute } from 'astro';
import { getSessionUser } from '../../../lib/auth';

export const GET: APIRoute = async ({ locals, cookies }) => {
  const sessionSecret = locals.runtime?.env?.SESSION_SECRET;
  if (!sessionSecret) {
    return new Response(JSON.stringify({ error: 'Server belum dikonfigurasi.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const user = await getSessionUser(cookies, sessionSecret);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Silakan login terlebih dahulu.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const apiUrl = `https://api.github.com/users/${encodeURIComponent(user.username)}/repos?sort=updated&per_page=30&type=owner`;
    const res = await fetch(apiUrl, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'KarawangDev-Web',
      },
    });

    if (!res.ok) {
      return new Response(
        JSON.stringify({ error: `Gagal mengambil daftar repo dari GitHub (HTTP ${res.status}).` }),
        {
          status: 502,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const repos = (await res.json()) as Array<{
      name: string;
      description: string | null;
      html_url: string;
      language: string | null;
      topics?: string[];
      fork: boolean;
      stargazers_count: number;
    }>;

    const items = repos
      .filter((r) => !r.fork)
      .map((r) => {
        const tech = new Set<string>();
        if (r.language) tech.add(r.language);
        if (Array.isArray(r.topics)) {
          for (const t of r.topics.slice(0, 5)) {
            if (t) tech.add(t);
          }
        }
        return {
          name: r.name,
          description: r.description || '',
          repo_url: r.html_url,
          tech_stack: Array.from(tech).join(', '),
          stars: r.stargazers_count,
        };
      });

    return new Response(JSON.stringify({ repos: items }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Gagal menghubungi GitHub API.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
