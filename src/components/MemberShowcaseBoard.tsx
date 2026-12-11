import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowBigUp, Crown, Dices, Flame, Handshake, MessageSquare, RefreshCw, Sparkles, TrendingUp } from 'lucide-react';
import type { RankedProjectItem } from '../lib/db';
import {
  getShowcaseMomentum,
  getShowcaseTopicMeta,
  isValidShowcaseTopic,
  normalizeShowcaseTopic,
  SHOWCASE_TOPICS,
  type ShowcaseMomentum,
  type ShowcaseTopicId,
} from '../lib/showcase';

interface MemberShowcaseBoardProps {
  initialProjects: RankedProjectItem[];
  initialTopic?: ShowcaseTopicId | 'all';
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

const KONAMI_SEQUENCE = [
  'arrowup',
  'arrowup',
  'arrowdown',
  'arrowdown',
  'arrowleft',
  'arrowright',
  'arrowleft',
  'arrowright',
  'b',
  'a',
];

const CONFETTI_PARTICLES = Array.from({ length: 16 }, (_, idx) => {
  const angle = (idx / 16) * Math.PI * 2;
  return {
    id: idx,
    dx: Math.round(Math.cos(angle) * (65 + (idx % 3) * 35)),
    dy: Math.round(Math.sin(angle) * (50 + (idx % 4) * 28) - 25),
    rotate: (idx % 2 === 0 ? 1 : -1) * (120 + idx * 18),
    color: idx % 3 === 0 ? '#10b981' : idx % 3 === 1 ? '#f59e0b' : '#38bdf8',
  };
});

function computeRanked(items: RankedProjectItem[]): RankedProjectItem[] {
  const sorted = [...items].sort((a, b) => b.upvotes - a.upvotes || b.id - a.id);
  return sorted.map((item, idx) => ({ ...item, rank: idx + 1 }));
}

export default function MemberShowcaseBoard({
  initialProjects,
  initialTopic = 'all',
}: MemberShowcaseBoardProps) {
  const [projects, setProjects] = useState<RankedProjectItem[]>(() => computeRanked(initialProjects));
  const [activeTopic, setActiveTopic] = useState<ShowcaseTopicId | 'all'>(initialTopic);
  const [collabOnly, setCollabOnly] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('rank');
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [burstId, setBurstId] = useState<number | null>(null);
  const [rankMoves, setRankMoves] = useState<Record<number, number>>({});
  const [gachaSpinning, setGachaSpinning] = useState(false);
  const [gachaHighlightId, setGachaHighlightId] = useState<number | null>(null);
  const [telemetryToast, setTelemetryToast] = useState<string | null>(null);
  const [confettiKey, setConfettiKey] = useState<number>(0);

  const prevRanksRef = useRef<Map<number, number>>(
    new Map(initialProjects.map((p) => [p.id, p.rank]))
  );
  const isVotingRef = useRef(false);
  const cardRefs = useRef<Map<number, HTMLElement>>(new Map());
  const toastTimerRef = useRef<number | null>(null);
  const gachaTimerRef = useRef<number | null>(null);

  const showToast = (msg: string, withConfetti = false) => {
    setTelemetryToast(msg);
    if (withConfetti) {
      setConfettiKey((k) => k + 1);
    }
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setTelemetryToast(null);
    }, 3400);
  };

  const applyLeaderboardUpdate = (nextList: RankedProjectItem[], votedProjectId?: number) => {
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

    if (votedProjectId !== undefined) {
      const votedItem = ranked.find((item) => item.id === votedProjectId);
      if (votedItem && votedItem.has_voted) {
        const delta = moves[votedItem.id] ?? 0;
        const author = votedItem.author_username ? `@${votedItem.author_username}` : 'builder';
        if (votedItem.rank === 1 && votedItem.upvotes > 0 && delta > 0) {
          showToast(`👑 TAKHTA BARU! ${votedItem.name} (${author}) naik ke #01!`, true);
        } else if (delta > 0) {
          showToast(
            `🚀 +1 dopamin untuk ${author} · ${votedItem.name} naik ke #${String(votedItem.rank).padStart(2, '0')}`,
            true
          );
        } else {
          showToast(`⚡ +1 dopamin terkirim ke ${author} (${votedItem.name})`);
        }
      }
    }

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
    const params = new URLSearchParams(window.location.search);
    const urlCat = params.get('cat');
    if (urlCat && isValidShowcaseTopic(urlCat)) {
      setActiveTopic(normalizeShowcaseTopic(urlCat));
    }
  }, []);

  const selectTopic = (next: ShowcaseTopicId | 'all') => {
    setActiveTopic(next);
    const url = new URL(window.location.href);
    if (next === 'all') {
      url.searchParams.delete('cat');
    } else {
      url.searchParams.set('cat', next);
    }
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  };

  useEffect(() => {
    let konamiIdx = 0;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === KONAMI_SEQUENCE[konamiIdx]) {
        konamiIdx += 1;
        if (konamiIdx === KONAMI_SEQUENCE.length) {
          konamiIdx = 0;
          showToast('🔥 PANTURA OVERDRIVE AKTIF — semua builder Karawang +100 semangat!', true);
        }
      } else {
        konamiIdx = key === KONAMI_SEQUENCE[0] ? 1 : 0;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (gachaTimerRef.current) window.clearTimeout(gachaTimerRef.current);
    };
  }, []);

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
    applyLeaderboardUpdate(optimistic, nextVoted ? project.id : undefined);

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

  const topicCounts = useMemo(() => {
    const counts = new Map<ShowcaseTopicId, number>();
    for (const item of projects) {
      const key = normalizeShowcaseTopic(item.topic);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [projects]);

  const visibleTopics = useMemo(
    () =>
      SHOWCASE_TOPICS.filter(
        (topic) => (topicCounts.get(topic.id) ?? 0) > 0 || activeTopic === topic.id
      ),
    [topicCounts, activeTopic]
  );

  const collabCount = useMemo(
    () => projects.filter((p) => Number(p.collab_open ?? 0) === 1).length,
    [projects]
  );

  const filteredByTopic = useMemo(
    () =>
      projects.filter((project) => {
        if (collabOnly && Number(project.collab_open ?? 0) !== 1) return false;
        if (activeTopic !== 'all' && normalizeShowcaseTopic(project.topic) !== activeTopic) {
          return false;
        }
        return true;
      }),
    [projects, activeTopic, collabOnly]
  );

  const displayed =
    sortMode === 'rank'
      ? filteredByTopic
      : [...filteredByTopic].sort((a, b) => b.id - a.id);

  const totalVotes = projects.reduce((sum, item) => sum + item.upvotes, 0);

  const handleGachaRepo = () => {
    if (gachaSpinning || displayed.length === 0) return;
    setGachaSpinning(true);
    if (gachaTimerRef.current) window.clearTimeout(gachaTimerRef.current);

    let step = 0;
    const totalSteps = Math.min(8, Math.max(4, displayed.length));
    const pool =
      displayed.length > 1 && gachaHighlightId !== null
        ? displayed.filter((item) => item.id !== gachaHighlightId)
        : displayed;
    const winner = pool[Math.floor(Math.random() * pool.length)];

    const tick = () => {
      if (step < totalSteps) {
        const preview = displayed[step % displayed.length];
        setGachaHighlightId(preview.id);
        step += 1;
        gachaTimerRef.current = window.setTimeout(tick, 65);
        return;
      }

      setGachaHighlightId(winner.id);
      setGachaSpinning(false);
      cardRefs.current.get(winner.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast(
        `🎲 Gacha mendarat di ${winner.name} (#${String(winner.rank).padStart(2, '0')} · ${getShowcaseTopicMeta(winner.topic).label})`
      );
      gachaTimerRef.current = window.setTimeout(() => {
        setGachaHighlightId(null);
      }, 4000);
    };

    tick();
  };

  if (projects.length === 0) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 p-10 text-center font-mono text-xs text-zinc-500 dark:border-white/10">
        BELUM ADA PROJECT ANGGOTA YANG DIPAMERKAN.
      </div>
    );
  }

  return (
    <div className="relative mt-6">
      {/* Floating Telemetry Toast + Confetti */}
      <AnimatePresence>
        {telemetryToast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="pointer-events-none fixed bottom-6 left-1/2 z-[85] -translate-x-1/2 px-4"
          >
            <div className="relative rounded-full border border-emerald-500/45 bg-zinc-950/95 px-4 py-2 font-mono text-[11px] font-semibold text-emerald-300 shadow-xl backdrop-blur-md">
              {confettiKey > 0 && (
                <div key={confettiKey} aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  {CONFETTI_PARTICLES.map((particle) => (
                    <motion.span
                      key={particle.id}
                      initial={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
                      animate={{
                        opacity: 0,
                        x: particle.dx,
                        y: particle.dy,
                        scale: 0.5,
                        rotate: particle.rotate,
                      }}
                      transition={{ duration: 0.75, ease: 'easeOut' }}
                      className="absolute h-2 w-2 rounded-sm"
                      style={{ backgroundColor: particle.color }}
                    />
                  ))}
                </div>
              )}
              <span>{telemetryToast}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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
          <button
            type="button"
            onClick={handleGachaRepo}
            disabled={gachaSpinning || displayed.length === 0}
            title="Acak 1 repo dari kategori aktif"
            className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 transition-colors hover:bg-amber-500/20 disabled:opacity-50 dark:text-amber-300"
          >
            <Dices className={`h-2.5 w-2.5 ${gachaSpinning ? 'animate-spin' : ''}`} />
            {gachaSpinning ? 'Mengacak...' : 'Gacha Repo'}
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

      {/* Category Filter Pills */}
      {visibleTopics.length > 0 && (
        <div
          role="tablist"
          aria-label="Filter kategori showcase"
          className="mt-4 flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTopic === 'all'}
            onClick={() => selectTopic('all')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-bold transition-colors ${
              activeTopic === 'all'
                ? 'border-zinc-950 bg-zinc-950 text-emerald-400 dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                : 'border-zinc-200 bg-white/80 text-zinc-700 hover:border-emerald-500/50 hover:text-emerald-700 dark:border-white/10 dark:bg-zinc-950/70 dark:text-zinc-300 dark:hover:border-emerald-400/50'
            }`}
          >
            <span>Semua</span>
            <span className="opacity-70">({projects.length})</span>
          </button>

          {visibleTopics.map((topic) => {
            const count = topicCounts.get(topic.id) ?? 0;
            const isActive = activeTopic === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => selectTopic(isActive ? 'all' : topic.id)}
                title={topic.description}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                  isActive
                    ? 'border-zinc-950 bg-zinc-950 text-emerald-400 dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                    : 'border-zinc-200 bg-white/80 text-zinc-700 hover:border-emerald-500/50 hover:text-emerald-700 dark:border-white/10 dark:bg-zinc-950/70 dark:text-zinc-300 dark:hover:border-emerald-400/50'
                }`}
              >
                <span>{topic.label}</span>
                <span className="opacity-70">({count})</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setCollabOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-bold transition-colors ${
              collabOnly
                ? 'border-amber-500 bg-amber-500 text-zinc-950'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300'
            }`}
          >
            <Handshake className="h-3.5 w-3.5" />
            <span>Open Collab</span>
            <span className="opacity-75">({collabCount})</span>
          </button>
        </div>
      )}

      {/* Animated Leaderboard Grid */}
      {displayed.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 p-10 text-center dark:border-white/10">
          <p className="font-mono text-xs text-zinc-500">
            BELUM ADA PROJECT DI KATEGORI {getShowcaseTopicMeta(activeTopic).label.toUpperCase()}.
          </p>
          <button
            type="button"
            onClick={() => selectTopic('all')}
            className="mt-4 inline-flex items-center rounded-full border border-emerald-500/40 bg-emerald-500/10 px-4 py-1.5 font-mono text-[11px] font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
          >
            Tampilkan Semua Project
          </button>
        </div>
      ) : (
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {displayed.map((project) => {
          const tags = project.tech_stack
            ? project.tech_stack.split(',').map((t) => t.trim()).filter(Boolean)
            : [];
          const topicMeta = getShowcaseTopicMeta(project.topic);
          const momentum = getShowcaseMomentum(project.rank, project.upvotes);
          const momentumClass = TIER_CLASSES[momentum.tier];
          const rankDelta = rankMoves[project.id] ?? 0;
          const isTop1 = project.rank === 1 && project.upvotes > 0;
          const isGachaWinner = gachaHighlightId === project.id;
          const rankLabel = `#${String(project.rank).padStart(2, '0')}`;

          return (
            <motion.article
              key={project.id}
              ref={(el) => {
                if (el) cardRefs.current.set(project.id, el);
                else cardRefs.current.delete(project.id);
              }}
              layout
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className={`group relative flex flex-col justify-between rounded-2xl border p-6 transition-all duration-200 ${
                isGachaWinner
                  ? 'border-amber-500 bg-amber-500/[0.07] ring-2 ring-amber-400/50 shadow-lg shadow-amber-500/10 dark:border-amber-400 dark:bg-amber-400/[0.08]'
                  : isTop1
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
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate font-mono text-base font-bold text-zinc-950 transition-colors group-hover:text-emerald-600 dark:text-zinc-50 dark:group-hover:text-emerald-400">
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

                {/* Single-line Category + Top Stack */}
                <div className="mt-2.5 flex items-center gap-1.5 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => selectTopic(activeTopic === topicMeta.id ? 'all' : topicMeta.id)}
                    title={`Filter kategori ${topicMeta.label}`}
                    className={`shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold transition-opacity hover:opacity-85 ${topicMeta.badgeClass}`}
                  >
                    {topicMeta.label}
                  </button>
                  {tags.slice(0, 2).map((tag) => (
                    <span
                      key={tag}
                      className="truncate whitespace-nowrap rounded bg-zinc-100 px-2 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-white/5 dark:text-zinc-400"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <p className="mt-3 line-clamp-3 min-h-[3.9rem] text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {project.description}
                </p>

                {Number(project.collab_open ?? 0) === 1 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/15 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-amber-800 dark:text-amber-300">
                      <Handshake className="h-2.5 w-2.5" /> Open Collab
                    </span>
                    {project.collab_roles && (
                      <span className="truncate font-mono text-[10px] text-amber-700 dark:text-amber-300/90">
                        {project.collab_roles}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-zinc-100 pt-3.5 dark:border-white/5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    {project.landing_slug && (
                      <a
                        href={`/p/${encodeURIComponent(project.landing_slug)}`}
                        className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-emerald-500/45 bg-emerald-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-500/25 dark:text-emerald-300"
                      >
                        Landing ↗
                      </a>
                    )}
                    {Number(project.feedback_count ?? 0) > 0 && project.landing_slug && (
                      <a
                        href={`/p/${encodeURIComponent(project.landing_slug)}#feedback`}
                        title="Lihat diskusi & feedback builder"
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-200 px-2 py-1 font-mono text-[10px] font-semibold text-zinc-600 hover:border-emerald-500/50 dark:border-white/10 dark:text-zinc-400"
                      >
                        <MessageSquare className="h-2.5 w-2.5" />
                        <span>{project.feedback_count}</span>
                      </a>
                    )}
                    {project.live_url && (
                      <a
                        href={project.live_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-zinc-300 bg-zinc-100/80 px-2.5 py-1 font-mono text-[11px] font-semibold text-zinc-700 transition-colors hover:border-emerald-500/50 hover:text-emerald-700 dark:border-white/15 dark:bg-white/5 dark:text-zinc-300 dark:hover:text-emerald-300"
                      >
                        Live ↗
                      </a>
                    )}
                    <a
                      href={project.repo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-zinc-300 bg-zinc-100/80 px-2.5 py-1 font-mono text-[11px] font-semibold text-zinc-700 transition-colors hover:border-emerald-500/50 hover:text-emerald-700 dark:border-white/15 dark:bg-white/5 dark:text-zinc-300 dark:hover:text-emerald-300"
                    >
                      Repo ↗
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
      )}
    </div>
  );
}
