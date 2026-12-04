import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Crown,
  MapPin,
  Sparkles,
  UserPlus,
  Zap,
} from 'lucide-react';
import type { BuilderLeaderboardEntry } from '../lib/db';
import {
  formatMemberCode,
  formatMemberNumber,
  getMemberTier,
  parseSkills,
} from '../lib/member';
import { BorderBeam } from './magicui/border-beam';

interface MemberSpotlightProps {
  members: BuilderLeaderboardEntry[];
  totalMemberCount: number;
  viewerUsername?: string | null;
  viewerId?: number | null;
}

function GitHubIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}

type SpotlightSlide =
  | { kind: 'member'; member: BuilderLeaderboardEntry }
  | { kind: 'open-slot'; nextId: number };

export default function MemberSpotlight({
  members,
  totalMemberCount,
  viewerUsername,
  viewerId,
}: MemberSpotlightProps) {
  const nextId = totalMemberCount + 1;
  const nextCode = formatMemberCode(nextId);
  const nextShort = formatMemberNumber(nextId);
  const nextTier = getMemberTier(nextId);

  const slides: SpotlightSlide[] = [
    ...members.slice(0, 8).map((member) => ({ kind: 'member' as const, member })),
    { kind: 'open-slot' as const, nextId },
  ];

  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const reduceMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (reduceMotion || paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % slides.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [paused, reduceMotion, slides.length]);

  const safeIdx = activeIdx % slides.length;
  const currentSlide = slides[safeIdx];

  const prevSlide = () => {
    setActiveIdx((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const nextSlide = () => {
    setActiveIdx((prev) => (prev + 1) % slides.length);
  };

  return (
    <section className="border-t border-zinc-200 py-20 dark:border-white/10">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        {/* Section Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
              SPOTLIGHT // COMMUNITY ROSTER
            </p>
            <h2 className="mt-2 text-3xl font-black uppercase tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-4xl">
              Developer di Balik Kode.
            </h2>
            <p className="mt-2 max-w-xl text-sm text-zinc-600 dark:text-zinc-400">
              Kenalan dengan developer Karawang yang aktif membangun produk, open-source, dan meramaikan ekosistem lokal.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/leaderboard"
              className="mr-2 font-mono text-xs font-semibold uppercase tracking-wider text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Semua Member ({totalMemberCount}) →
            </a>
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Member sebelumnya"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 transition-colors hover:border-emerald-500/60 hover:text-emerald-600 dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-emerald-400/60 dark:hover:text-emerald-400"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Member berikutnya"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 transition-colors hover:border-emerald-500/60 hover:text-emerald-600 dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-emerald-400/60 dark:hover:text-emerald-400"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main 12-Col Grid: Rotating Profile Card + Bold Join CTA */}
        <div
          className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* Left 7 Cols: Live Rotating Member Pass */}
          <div className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-white/95 p-6 shadow-sm dark:border-white/10 dark:bg-zinc-950/90 dark:shadow-none sm:p-8 lg:col-span-7 flex flex-col justify-between min-h-[340px]">
            <BorderBeam size={160} duration={10} />

            <AnimatePresence mode="wait">
              {currentSlide.kind === 'member' ? (
                <motion.div
                  key={`member-${currentSlide.member.id}`}
                  initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -12, filter: 'blur(4px)' }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-1 flex-col justify-between"
                >
                  <div>
                    {/* Top Serial Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-4 dark:border-white/10">
                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="font-bold tracking-wider text-zinc-950 dark:text-zinc-100">
                          {formatMemberCode(currentSlide.member.id)}
                        </span>
                        <span className="text-zinc-400">//</span>
                        <span className="text-zinc-500 dark:text-zinc-400">
                          {getMemberTier(currentSlide.member.id).label}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-700 dark:text-amber-300">
                        <Crown className="h-3 w-3" />
                        BUILDER RANK #{String(currentSlide.member.builder_rank).padStart(2, '0')}
                      </span>
                    </div>

                    {/* Member Identity */}
                    <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start">
                      <div className="relative shrink-0 self-start">
                        <img
                          src={
                            currentSlide.member.avatar_url ||
                            `https://github.com/${currentSlide.member.username}.png`
                          }
                          alt={currentSlide.member.name || currentSlide.member.username}
                          width="76"
                          height="76"
                          className="h-16 w-16 rounded-2xl border border-zinc-200 object-cover shadow-sm dark:border-white/15 sm:h-20 sm:w-20"
                        />
                        <span className="absolute -bottom-2 -right-2 rounded-md border border-zinc-200 bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-400 dark:border-emerald-400/40">
                          {formatMemberNumber(currentSlide.member.id)}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                          <h3 className="text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                            {currentSlide.member.name || currentSlide.member.username}
                          </h3>
                          <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            @{currentSlide.member.username}
                          </span>
                        </div>

                        <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          <MapPin className="h-3 w-3 text-emerald-500" />
                          {currentSlide.member.role || 'Developer'} ·{' '}
                          {currentSlide.member.zone || 'Karawang, ID'}
                        </p>

                        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                          {currentSlide.member.bio ||
                            'Aktif mengeksplorasi arsitektur web, tools produktivitas, dan proyek open-source di Karawang.'}
                        </p>

                        {parseSkills(currentSlide.member.skills).length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {parseSkills(currentSlide.member.skills)
                              .slice(0, 4)
                              .map((skill) => (
                                <span
                                  key={skill}
                                  className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-[10px] text-zinc-700 dark:bg-white/5 dark:text-zinc-300"
                                >
                                  {skill}
                                </span>
                              ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Stats + Profile CTA */}
                  <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-100 pt-5 dark:border-white/10">
                    <div className="flex items-center gap-5 font-mono text-xs">
                      <div>
                        <span className="text-[10px] uppercase text-zinc-500">Karya </span>
                        <strong className="text-zinc-950 dark:text-zinc-50">
                          {currentSlide.member.project_count}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-zinc-500">Upvotes </span>
                        <strong className="text-emerald-600 dark:text-emerald-400">
                          ▲ {currentSlide.member.upvotes_received}
                        </strong>
                      </div>
                      <div className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-300">
                        <Zap className="h-3 w-3" />
                        <strong>{currentSlide.member.score} PTS</strong>
                      </div>
                    </div>

                    <a
                      href={`/u/${currentSlide.member.username}`}
                      className="group inline-flex items-center gap-2 rounded-full bg-zinc-950 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-50 transition-colors hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
                    >
                      Buka Profil
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </a>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="open-slot-slide"
                  initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -12, filter: 'blur(4px)' }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-1 flex-col justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-zinc-200 pb-4 dark:border-white/15">
                      <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        <Sparkles className="h-3.5 w-3.5" />
                        OPEN SERIAL // {nextCode}
                      </span>
                      <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        {nextTier.label}
                      </span>
                    </div>

                    <div className="mt-6 flex items-center gap-5">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-2 border-dashed border-emerald-500/40 bg-emerald-500/[0.06] font-mono text-xl font-black text-emerald-600 dark:text-emerald-400">
                        {nextShort}
                      </div>
                      <div>
                        <h3 className="text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                          Slot Developer Berikutnya: Kamu?
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                          Masuk sekali klik pakai akun GitHub untuk otomatis mendapatkan Developer Pass, link profil{' '}
                          <code className="font-mono text-emerald-600 dark:text-emerald-400">
                            karawangdev.my.id/u/kamu
                          </code>
                          , dan badge SVG buat README.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-zinc-200 pt-5 dark:border-white/15">
                    <span className="font-mono text-[11px] text-zinc-500">
                      {nextId <= 10
                        ? `Masih masuk gelombang GENESIS (${10 - nextId + 1} slot tersisa)`
                        : 'Gratis & Open-Source selamanya'}
                    </span>

                    <a
                      href={viewerUsername ? `/u/${viewerUsername}` : '/api/auth/login'}
                      className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-950 transition-colors hover:bg-emerald-400"
                    >
                      <GitHubIcon className="h-3.5 w-3.5" />
                      {viewerUsername ? 'Buka Profil Saya' : `Klaim ${nextShort} via GitHub`}
                    </a>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quick Member Avatar Switcher Strip */}
            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-4 dark:border-white/5">
              {slides.map((slide, idx) => {
                const isActive = idx === safeIdx;
                if (slide.kind === 'member') {
                  return (
                    <button
                      key={`pill-${slide.member.id}`}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      className={`inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 font-mono text-[11px] transition-all ${
                        isActive
                          ? 'border-emerald-500 bg-emerald-500/15 font-bold text-emerald-700 dark:border-emerald-400 dark:text-emerald-300'
                          : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400'
                      }`}
                    >
                      <img
                        src={
                          slide.member.avatar_url ||
                          `https://github.com/${slide.member.username}.png`
                        }
                        alt={slide.member.username}
                        width="20"
                        height="20"
                        className="h-5 w-5 rounded-full object-cover"
                      />
                      <span>{formatMemberNumber(slide.member.id)}</span>
                    </button>
                  );
                }

                return (
                  <button
                    key="pill-open-slot"
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`inline-flex items-center gap-1.5 rounded-full border border-dashed px-3 py-1 font-mono text-[11px] transition-all ${
                      isActive
                        ? 'border-emerald-500 bg-emerald-500/15 font-bold text-emerald-700 dark:border-emerald-400 dark:text-emerald-300'
                        : 'border-zinc-300 text-zinc-500 hover:border-emerald-500/50 dark:border-white/15 dark:text-zinc-400'
                    }`}
                  >
                    <UserPlus className="h-3 w-3" />
                    <span>{nextShort}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 5 Cols: High-Contrast Join Community CTA Card */}
          <div className="flex flex-col justify-between rounded-3xl border border-emerald-500/35 bg-gradient-to-br from-emerald-500/[0.12] via-white to-white p-6 shadow-sm dark:border-emerald-400/35 dark:from-emerald-500/[0.12] dark:via-zinc-950 dark:to-zinc-950 dark:shadow-none sm:p-8 lg:col-span-5">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                NEXT BADGE: {nextCode}
              </div>

              <h3 className="mt-4 text-2xl font-black uppercase tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-3xl">
                Ngoding di Karawang? <span className="text-emerald-600 dark:text-emerald-400">Gabung Sini.</span>
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Nggak perlu jago dulu atau punya ribuan stars. Yang penting ada niat eksplor, bikin sesuatu, dan tumbuh bareng builder lokal.
              </p>

              <ul className="mt-5 space-y-2.5 text-xs text-zinc-700 dark:text-zinc-300">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 font-mono font-bold text-emerald-600 dark:text-emerald-400">01.</span>
                  <span>
                    Otomatis dapat <strong>Serial Member Pass</strong> ({nextShort}) &amp; halaman profil publik.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 font-mono font-bold text-emerald-600 dark:text-emerald-400">02.</span>
                  <span>
                    Pamerkan repo GitHub di <strong>Showcase Leaderboard</strong> + kumpulkan skor aktivitas.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 font-mono font-bold text-emerald-600 dark:text-emerald-400">03.</span>
                  <span>
                    Copy badge SVG live untuk langsung dipajang di <strong>GitHub README</strong>.
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-8 flex flex-col gap-2.5 sm:flex-row lg:flex-col xl:flex-row">
              {viewerUsername ? (
                <a
                  href={`/u/${viewerUsername}`}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-zinc-950 px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-zinc-50 transition-colors hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
                >
                  Profil Saya ({viewerId ? formatMemberNumber(viewerId) : `@${viewerUsername}`}) →
                </a>
              ) : (
                <a
                  href="/api/auth/login"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-zinc-950 px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-zinc-50 transition-colors hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
                >
                  <GitHubIcon className="h-4 w-4" />
                  Join via GitHub ↗
                </a>
              )}

              <a
                href="/showcase"
                className="inline-flex items-center justify-center rounded-full border border-zinc-300 bg-white/80 px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-zinc-800 transition-colors hover:border-emerald-500/60 hover:text-emerald-700 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-400/50 dark:hover:text-emerald-300"
              >
                {viewerUsername ? 'Submit Karya' : 'Lihat Showcase'}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
