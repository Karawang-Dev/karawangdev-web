import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowBigUp, Crown, Flame, RefreshCw, Sparkles, TrendingUp } from 'lucide-react';
import type { RankedProjectItem } from '../lib/db';
import { getShowcaseMomentum, type ShowcaseMomentum } from '../lib/showcase';

interface MemberShowcaseBoardProps {
  initialProjects: RankedProjectItem[];
}

type SortMode = 'rank' | 'newest';

const TIER_CLASSES: Record<ShowcaseMomentum['tier'], string> = {
  leader: 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  cracked: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  hot: 'border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-300',
  rising: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  active: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  fresh: 'border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-white/10 dark:bg-white/5 dark:text-zinc-400',
};

function computeRanked(items: RankedProjectItem[]): RankedProjectItem[] {
  const sorted = [...items].sort((a, b) => b.upvotes - a.upvotes || b.id - a.id);
  return sorted.map((item, idx) => ({ ...item, rank: idx + 1 }));
}

export default function MemberShowcaseBoard({ initialProjects }: MemberShowcaseBoardProps) {
  const [projects, setProjects] = useState<RankedProjectItem[]>(() => computeRanked(initialProjects));
  const [sortMode, setSortMode] = useState<SortMode>('rank');
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [burstId, setBurstId] = useState<number | null>(null);
  const [rankMoves, setRankMoves] = useState<Record<number, number>>({});

  const prevRanksRef = useRef<Map<number, number>>(
    new Map(initialProjects.map((p) => [p.id, p.rank]))
  );
  const isVotingRef = useRef(false);

  const applyLeaderboardUpdate = (nextList: RankedProjectItem[]) => {
    const ranked = computeRanked(nextList);
    const moves: Record<number, number> = {};
    const nextRankMap = new Map<number, number>();

    for (const item of ranked) {
      nextRankMap.set(item.id, item.rank);
      const prevRank = prevRanksRef.current.get(item.id);
      if (prevRank !== undefined && prevRank !== item.rank) {
        moves[item.id] = prevRank - item.rank; // positive = moved up
      }
    }

    prevRanksRef.current = nextRankMap;
    setProjects(ranked);

    if (Object.keys(moves).length > 0) {
      setRankMoves(moves);
      setTimeout(() => {
        setRankMoves({});
      }, 2800);
    }
  };

  const fetchLatest = async () => {
    if (isVotingRef.current) return;
    setSyncing(true);
    try {
      const res = await fetch('/api/projects/upvote', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { projects?: RankedProjectItem[] };
      if (Array.isArray(data.projects)) {
        applyLeaderboardUpdate(data.projects);
      }
    } catch {
      // Ignore transient offline errors during background sync
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchLatest();
      }
    }, 8000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchLatest();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const handleUpvote = async (project: RankedProjectItem) => {
    if (pendingId !== null) return;

    const nextVoted = !project.has_voted;
    const optimistic = projects.map((p) =>
      p.id === project.id
        ? { ...p, has_voted: nextVoted, upvotes: Math.max(0, p.upvotes + (nextVoted ? 1 : -1)) }
        : p
    );

    if (nextVoted) {
      setBurstId(project.id);
      setTimeout(() => setBurstId((cur) => (cur === project.id ? null : cur)), 700);
    }

    isVotingRef.current = true;
    setPendingId(project.id);
    applyLeaderboardUpdate(optimistic);

    try {
      const res = await fetch('/api/projects/upvote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: project.id }),
      });
      if (res.ok) {
        const data = (await res.json()) as { projects?: RankedProjectItem[] };
        if (Array.isArray(data.projects)) {
          applyLeaderboardUpdate(data.projects);
        }
      }
    } catch {
      // Rollback silently via fresh fetch on next sync
    } finally {
      isVotingRef.current = false;
      setPendingId(null);
    }
  };

  const displayed =
    sortMode === 'rank'
      ? projects
      : [...projects].sort((a, b) => b.id - a.id);

  const totalVotes = projects.reduce((sum, item) => sum + item.upvotes, 0);

  if (projects.length === 0) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 p-10 text-center font-mono text-xs text-zinc-500 dark:border-white/10">
        BELUM ADA PROJECT ANGGOTA YANG DIPAMERKAN.
      </div>
    );
  }

  return (
    <div className="mt-6">
      {/* Realtime Telemetry Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white/80 px-4 py-3 shadow-sm backdrop-blur dark:border-white/10 dark:bg-zinc-950/75 dark:shadow-none">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
          <span className="inline-flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            LIVE RANKING
          </span>
          <span className="text-zinc-400 dark:text-zinc-600">//</span>
          <span className="text-zinc-600 dark:text-zinc-400">
            <strong className="text-zinc-950 dark:text-zinc-100">{totalVotes}</strong> total upvote
          </span>
          <button
            type="button"
            onClick={() => void fetchLatest()}
            title="Sinkronkan ranking sekarang"
            className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-0.5 text-[10px] text-zinc-600 transition-colors hover:border-emerald-500/50 hover:text-emerald-600 dark:border-white/10 dark:text-zinc-400 dark:hover:text-emerald-400"
          >
            <RefreshCw className={`h-2.5 w-2.5 ${syncing ? 'animate-spin text-emerald-500' : ''}`} />
            Sync
          </button>
        </div>

        <div className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-100/90 p-1 dark:border-white/10 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setSortMode('rank')}
            className={`rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${
              sortMode === 'rank'
                ? 'bg-zinc-950 text-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            Top Rank
          </button>
          <button
            type="button"
            onClick={() => setSortMode('newest')}
            className={`rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${
              sortMode === 'newest'
                ? 'bg-zinc-950 text-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            Terbaru
          </button>
        </div>
      </div>

      {/* Animated Leaderboard Grid */}
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {displayed.map((project) => {
          const tags = project.tech_stack
            ? project.tech_stack.split(',').map((t) => t.trim()).filter(Boolean)
            : [];
          const momentum = getShowcaseMomentum(project.rank, project.upvotes);
          const momentumClass = TIER_CLASSES[momentum.tier];
          const rankDelta = rankMoves[project.id] ?? 0;
          const isTop1 = project.rank === 1 && project.upvotes > 0;
          const rankLabel = `#${String(project.rank).padStart(2, '0')}`;

          return (
            <motion.article
              key={project.id}
              layout
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className={`group relative flex flex-col justify-between rounded-2xl border p-6 transition-colors duration-200 ${
                isTop1
                  ? 'border-amber-500/50 bg-gradient-to-b from-amber-500/[0.06] to-white shadow-md shadow-amber-500/5 dark:border-amber-400/40 dark:from-amber-400/[0.07] dark:to-zinc-950/95'
                  : 'border-zinc-200 bg-white/95 shadow-sm hover:border-emerald-500/50 dark:border-white/10 dark:bg-zinc-950/90 dark:shadow-none dark:hover:border-emerald-400/50'
              }`}
            >
              <div>
                {/* Rank Strip + Momentum Gimmick */}
                <div className="mb-4 flex items-center justify-between gap-2 border-b border-zinc-100 pb-3 dark:border-white/5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] font-black tracking-wider ${
                        isTop1
                          ? 'bg-amber-500 text-zinc-950'
                          : project.rank <= 3 && project.upvotes > 0
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-zinc-100 text-zinc-600 dark:bg-white/5 dark:text-zinc-400'
                      }`}
                    >
                      {isTop1 && <Crown className="h-3 w-3" />}
                      RANK {rankLabel}
                    </span>

                    <AnimatePresence>
                      {rankDelta > 0 && (
                        <motion.span
                          initial={{ opacity: 0, y: 4, scale: 0.9 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400"
                        >
                          <TrendingUp className="h-2.5 w-2.5" />+{rankDelta}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider ${momentumClass}`}
                  >
                    {project.upvotes >= 6 ? (
                      <Flame className="h-2.5 w-2.5" />
                    ) : (
                      <Sparkles className="h-2.5 w-2.5" />
                    )}
                    {momentum.label}
                  </span>
                </div>

                {/* Repo Name + Author Link */}
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-mono text-base font-bold text-zinc-950 group-hover:text-emerald-600 dark:text-zinc-50 dark:group-hover:text-emerald-400 transition-colors">
                    {project.name}
                  </h3>
                  {project.author_username && (
                    <a
                      href={`/u/${project.author_username}`}
                      className="shrink-0 rounded-full border border-zinc-200 px-2.5 py-0.5 font-mono text-[10px] text-zinc-600 transition-colors hover:border-emerald-500/50 hover:text-emerald-600 dark:border-white/10 dark:text-zinc-400 dark:hover:border-emerald-400/50 dark:hover:text-emerald-400"
                    >
                      @{project.author_username}
                    </a>
                  )}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {project.description}
                </p>
              </div>

              <div className="mt-6">
                {tags.length > 0 && (
                  <div className="mb-4 flex flex-wrap gap-1.5">
                    {tags.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-[10px] text-zinc-700 dark:bg-white/5 dark:text-zinc-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-white/5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {project.live_url && (
                      <a
                        href={project.live_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                      >
                        Live ↗
                      </a>
                    )}
                    <a
                      href={project.repo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center font-mono text-xs font-bold uppercase tracking-wider text-emerald-600 hover:underline dark:text-emerald-400"
                    >
                      Open Repo ↗
                    </a>
                  </div>

                  <div className="relative">
                    <AnimatePresence>
                      {burstId === project.id && (
                        <motion.span
                          initial={{ opacity: 1, y: 0, scale: 0.8 }}
                          animate={{ opacity: 0, y: -22, scale: 1.1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.55 }}
                          className="pointer-events-none absolute -top-2 right-3 font-mono text-xs font-black text-emerald-500"
                        >
                          +1
                        </motion.span>
                      )}
                    </AnimatePresence>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      disabled={pendingId === project.id}
                      onClick={() => void handleUpvote(project)}
                      aria-pressed={project.has_voted}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-xs font-bold transition-all ${
                        project.has_voted
                          ? 'border-emerald-500 bg-emerald-500 text-zinc-950 shadow-sm shadow-emerald-500/20 dark:border-emerald-400 dark:bg-emerald-400'
                          : 'border-zinc-300 bg-zinc-50 text-zinc-700 hover:border-emerald-500/60 hover:text-emerald-700 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-emerald-400/60 dark:hover:text-emerald-300'
                      }`}
                    >
                      <ArrowBigUp
                        className={`h-4 w-4 transition-transform ${
                          project.has_voted ? 'fill-current -translate-y-0.5' : ''
                        }`}
                      />
                      <span>{project.upvotes}</span>
                    </motion.button>
                  </div>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </div>
  );
}
