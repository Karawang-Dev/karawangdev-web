import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, GitBranch, Loader2, Search, Sparkles, Star } from 'lucide-react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { fetchMemberGithubRepos, type GitHubRepoSummary as RepoItem } from '../lib/github';
import { inferShowcaseTopic, SHOWCASE_TOPICS, type ShowcaseTopicId } from '../lib/showcase';

interface RepoPickerProps {
  username: string;
  avatarUrl?: string | null;
  redirectTo?: string;
  existingRepoUrls?: string[];
  modal?: boolean;
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Astro: '#ff5a03',
  Python: '#3572A5',
  Go: '#00ADD8',
  Rust: '#dea584',
  Dart: '#00B4AB',
  PHP: '#4F5D95',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Vue: '#41b883',
  Svelte: '#ff3e00',
};

export default function RepoPicker({
  username,
  avatarUrl,
  redirectTo,
  existingRepoUrls = [],
  modal = false,
}: RepoPickerProps) {
  const [open, setOpen] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [repos, setRepos] = useState<RepoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<RepoItem | null>(null);
  const [topic, setTopic] = useState<ShowcaseTopicId>('other');
  const [suggestedTopic, setSuggestedTopic] = useState<ShowcaseTopicId | null>(null);
  const [liveUrl, setLiveUrl] = useState('');
  const showcasedSet = new Set(existingRepoUrls.map((url) => url.toLowerCase()));

  const handleSelectRepo = (repo: RepoItem) => {
    setSelected(repo);
    const inferred = inferShowcaseTopic({
      name: repo.name,
      description: repo.description,
      techStack: repo.tech_stack,
    });
    setSuggestedTopic(inferred);
    setTopic(inferred);
  };

  useEffect(() => {
    const onToggle = () => setOpen((prev) => !prev);
    const onOpen = () => setOpen(true);
    window.addEventListener('repo-picker:toggle', onToggle);
    window.addEventListener('repo-picker:open', onOpen);
    return () => {
      window.removeEventListener('repo-picker:toggle', onToggle);
      window.removeEventListener('repo-picker:open', onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open || hasLoaded) return;
    let active = true;
    setLoading(true);
    async function load() {
      try {
        const items = await fetchMemberGithubRepos(username);
        if (active) {
          setRepos(items);
          setHasLoaded(true);
        }
      } catch {
        if (active) setError('Gagal memuat daftar repository GitHub.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [open, hasLoaded, username]);

  const filtered = search.trim()
    ? repos.filter(
        (r) =>
          r.name.toLowerCase().includes(search.toLowerCase()) ||
          r.description.toLowerCase().includes(search.toLowerCase()) ||
          r.tech_stack.toLowerCase().includes(search.toLowerCase())
      )
    : repos;

  useEffect(() => {
    if (!modal || !open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal, open]);

  if (!open) return null;

  const cardNode = (
    <Card
      className={
        modal
          ? 'w-full max-w-3xl border-emerald-500/40 bg-white p-6 shadow-2xl dark:border-emerald-400/35 dark:bg-zinc-950'
          : 'mt-8 border-emerald-500/35 p-6 shadow-lg dark:border-emerald-400/30'
      }
    >
      <form action="/api/projects" method="POST">
        <div className="flex flex-col gap-4 border-b border-zinc-200 pb-5 dark:border-zinc-800/80 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            {avatarUrl && (
              <img
                src={avatarUrl}
                alt={username}
                className="h-9 w-9 rounded-full border border-zinc-300 object-cover dark:border-zinc-700"
              />
            )}
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Pamerkan Project Anda</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Pilih repository dari <span className="font-mono text-emerald-600 dark:text-emerald-400">@{username}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari repository..."
                className="pl-9 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="shrink-0 rounded-full border border-zinc-300 px-3 py-1.5 font-mono text-[11px] text-zinc-600 hover:border-zinc-400 hover:text-zinc-950 dark:border-white/15 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              Tutup
            </button>
          </div>
        </div>

        <div className="mt-5 grid max-h-[380px] grid-cols-1 gap-3 overflow-y-auto pr-1 md:grid-cols-2">
          {loading ? (
            <div className="col-span-full flex items-center justify-center gap-2 py-12 text-xs text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
              Memuat repository GitHub Anda...
            </div>
          ) : error ? (
            <div className="col-span-full py-10 text-center text-xs text-rose-400">{error}</div>
          ) : filtered.length === 0 ? (
            <div className="col-span-full py-10 text-center text-xs text-zinc-500">
              Tidak ada repository yang cocok.
            </div>
          ) : (
            filtered.map((repo) => {
              const isAlreadyShowcased = showcasedSet.has(repo.repo_url.toLowerCase());
              const isSelected = selected?.repo_url === repo.repo_url;
              const techList = repo.tech_stack
                ? repo.tech_stack.split(',').map((t) => t.trim()).filter(Boolean)
                : [];
              const primaryLang = techList[0];

              return (
                <button
                  key={repo.repo_url}
                  type="button"
                  disabled={isAlreadyShowcased}
                  onClick={() => !isAlreadyShowcased && handleSelectRepo(repo)}
                  className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                    isAlreadyShowcased
                      ? 'cursor-not-allowed border-zinc-200/80 bg-zinc-100/70 opacity-60 dark:border-zinc-800/70 dark:bg-zinc-900/40'
                      : isSelected
                        ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                        : 'border-zinc-200 bg-zinc-50/80 hover:border-zinc-400 dark:border-zinc-800 dark:bg-[#0a0a0a] dark:hover:border-zinc-600'
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <GitBranch className="h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" />
                      <span className="truncate font-mono text-sm font-semibold text-zinc-900 group-hover:text-emerald-600 dark:text-zinc-100 dark:group-hover:text-emerald-400">
                        {repo.name}
                      </span>
                    </div>
                    <Badge variant={isSelected ? 'solid' : 'default'}>
                      {isAlreadyShowcased ? (
                        'Sudah di Showcase'
                      ) : isSelected ? (
                        <span className="inline-flex items-center gap-1">
                          <Check className="h-3 w-3" /> Dipilih
                        </span>
                      ) : (
                        'Pilih'
                      )}
                    </Badge>
                  </div>

                  <p className="mt-2 line-clamp-2 min-h-[2.25rem] w-full text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {repo.description || 'Tidak ada deskripsi repository.'}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {primaryLang && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-300">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: LANG_COLORS[primaryLang] || '#10b981' }}
                        />
                        {primaryLang}
                      </span>
                    )}
                    {repo.stars > 0 && (
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Star className="h-3 w-3 text-amber-400" />
                        {repo.stars}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <input type="hidden" name="repo_url" value={selected?.repo_url || ''} required />
        <input type="hidden" name="name" value={selected?.name || ''} required />
        <input
          type="hidden"
          name="description"
          value={selected ? selected.description || `Project ${selected.name} oleh @${username}` : ''}
          required
        />
        <input type="hidden" name="tech_stack" value={selected?.tech_stack || ''} />
        <input type="hidden" name="topic" value={topic} />
        {redirectTo && <input type="hidden" name="redirect_to" value={redirectTo} />}

        <div className="mt-5 border-t border-zinc-200 pt-5 dark:border-zinc-800/80">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Kategori Project{' '}
              {selected && suggestedTopic && (
                <span className="ml-1 inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-2.5 w-2.5" /> Auto-suggest
                </span>
              )}
            </label>
            {selected && (
              <span className="font-mono text-[10px] text-zinc-500">
                Klik untuk menyesuaikan jika perlu
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SHOWCASE_TOPICS.map((item) => {
              const active = topic === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!selected}
                  onClick={() => setTopic(item.id)}
                  title={item.description}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
                    active
                      ? 'border-emerald-500 bg-emerald-500 text-zinc-950 shadow-sm dark:border-emerald-400 dark:bg-emerald-400'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-emerald-500/50 hover:text-emerald-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-emerald-400/50'
                  }`}
                >
                  <span>{item.label}</span>
                  {selected && suggestedTopic === item.id && !active && (
                    <span className="text-[9px] uppercase opacity-70">(auto)</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1">
            <label htmlFor="project-live-url" className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Live Demo URL <span className="text-zinc-400 dark:text-zinc-600">(opsional)</span>
            </label>
            <div className="relative mt-1.5">
              <ExternalLink className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
              <Input
                id="project-live-url"
                name="live_url"
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://project-anda.pages.dev"
                className="pl-9"
              />
            </div>
          </div>
          <Button type="submit" disabled={!selected} className="rounded-full px-6 text-xs font-semibold">
            Publikasikan Project
          </Button>
        </div>
      </form>
    </Card>
  );

  if (modal) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pamerkan Project Anda"
        className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-black/65 px-4 py-12 backdrop-blur-sm sm:py-16"
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
      >
        {cardNode}
      </div>
    );
  }

  return cardNode;
}
