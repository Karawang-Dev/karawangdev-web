export interface GitHubRepoSummary {
  name: string;
  description: string;
  repo_url: string;
  tech_stack: string;
  stars: number;
}

interface GitHubApiRepo {
  name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  topics?: string[];
  fork: boolean;
  stargazers_count: number;
}

/** Fetches non-fork public GitHub repos via authenticated backend first, then public GitHub API. */
export async function fetchMemberGithubRepos(username: string): Promise<GitHubRepoSummary[]> {
  const res = await fetch('/api/projects/my-repos');
  if (res.ok) {
    const data = (await res.json()) as { repos?: GitHubRepoSummary[] };
    return data.repos ?? [];
  }

  const ghRes = await fetch(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=30&type=owner`,
    { headers: { Accept: 'application/vnd.github+json' } }
  );
  if (!ghRes.ok) {
    throw new Error('Gagal memuat daftar repository GitHub.');
  }

  const ghRepos = (await ghRes.json()) as GitHubApiRepo[];
  return ghRepos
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
}
