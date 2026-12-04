import type { APIRoute } from 'astro';

interface RepoInfo {
  name: string;
  description: string;
  tech_stack: string;
  repo_url: string;
}

function parseRepoUrl(rawUrl: string): { provider: 'github' | 'gitlab'; owner: string; repo: string } | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.toLowerCase();
    const parts = url.pathname.replace(/^\/+|\/+$/g, '').replace(/\.git$/, '').split('/');

    if (parts.length < 2 || !parts[0] || !parts[1]) {
      return null;
    }

    if (host === 'github.com' || host === 'www.github.com') {
      return { provider: 'github', owner: parts[0], repo: parts[1] };
    }

    if (host === 'gitlab.com' || host === 'www.gitlab.com') {
      return { provider: 'gitlab', owner: parts[0], repo: parts.slice(1).join('/') };
    }

    return null;
  } catch {
    return null;
  }
}

export const GET: APIRoute = async ({ url }) => {
  const repoUrl = url.searchParams.get('url')?.trim();
  if (!repoUrl) {
    return new Response(JSON.stringify({ error: 'Parameter url wajib diisi.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const parsed = parseRepoUrl(repoUrl);
  if (!parsed) {
    return new Response(
      JSON.stringify({ error: 'URL tidak valid. Gunakan link repository GitHub atau GitLab.' }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  try {
    let info: RepoInfo;

    if (parsed.provider === 'github') {
      const apiUrl = `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`;
      const res = await fetch(apiUrl, {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'KarawangDev-Web',
        },
      });

      if (!res.ok) {
        const msg =
          res.status === 404
            ? 'Repository GitHub tidak ditemukan atau bersifat private.'
            : `Gagal mengambil data dari GitHub (HTTP ${res.status}).`;
        return new Response(JSON.stringify({ error: msg }), {
          status: res.status === 404 ? 404 : 502,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const data = (await res.json()) as {
        name?: string;
        description?: string | null;
        language?: string | null;
        topics?: string[];
        html_url?: string;
      };

      const techItems = new Set<string>();
      if (data.language) techItems.add(data.language);
      if (Array.isArray(data.topics)) {
        for (const topic of data.topics.slice(0, 5)) {
          if (topic) techItems.add(topic);
        }
      }

      info = {
        name: data.name || parsed.repo,
        description: data.description || '',
        tech_stack: Array.from(techItems).join(', '),
        repo_url: data.html_url || repoUrl,
      };
    } else {
      const projectPath = encodeURIComponent(`${parsed.owner}/${parsed.repo}`);
      const apiUrl = `https://gitlab.com/api/v4/projects/${projectPath}`;
      const res = await fetch(apiUrl, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'KarawangDev-Web',
        },
      });

      if (!res.ok) {
        const msg =
          res.status === 404
            ? 'Repository GitLab tidak ditemukan atau bersifat private.'
            : `Gagal mengambil data dari GitLab (HTTP ${res.status}).`;
        return new Response(JSON.stringify({ error: msg }), {
          status: res.status === 404 ? 404 : 502,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const data = (await res.json()) as {
        name?: string;
        description?: string | null;
        topics?: string[];
        web_url?: string;
      };

      const techItems = Array.isArray(data.topics) ? data.topics.slice(0, 6).filter(Boolean) : [];

      info = {
        name: data.name || parsed.repo,
        description: data.description || '',
        tech_stack: techItems.join(', '),
        repo_url: data.web_url || repoUrl,
      };
    }

    return new Response(JSON.stringify(info), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(
      JSON.stringify({ error: 'Terjadi kesalahan saat menghubungi server repository.' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
