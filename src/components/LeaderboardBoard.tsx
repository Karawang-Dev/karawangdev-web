import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Award, Crown, MapPin, Search, Trophy, Zap } from 'lucide-react';
import type { BuilderLeaderboardEntry } from '../lib/db';
import {
  formatMemberCode,
  formatMemberNumber,
  getMemberAffiliation,
  getMemberAvailability,
  getMemberTier,
  KARAWANG_ZONES,
  MEMBER_AFFILIATIONS,
  MEMBER_AVAILABILITIES,
  parseSkills,
} from '../lib/member';
import { Input } from './ui/input';

interface LeaderboardBoardProps {
  entries: BuilderLeaderboardEntry[];
  currentUsername?: string | null;
}

const PODIUM_STYLES = [
  {
    badge: 'RANK #01 // TOP BUILDER',
    border: 'border-amber-500/50 bg-gradient-to-b from-amber-500/[0.08] to-white dark:border-amber-400/40 dark:from-amber-400/[0.08] dark:to-zinc-950/95',
    pill: 'bg-amber-500 text-zinc-950',
  },
  {
    badge: 'RANK #02 // RUNNER UP',
    border: 'border-emerald-500/45 bg-gradient-to-b from-emerald-500/[0.06] to-white dark:border-emerald-400/35 dark:from-emerald-400/[0.07] dark:to-zinc-950/95',
    pill: 'bg-emerald-500 text-zinc-950',
  },
  {
    badge: 'RANK #03 // PODIUM',
    border: 'border-cyan-500/40 bg-gradient-to-b from-cyan-500/[0.05] to-white dark:border-cyan-400/35 dark:from-cyan-400/[0.06] dark:to-zinc-950/95',
    pill: 'bg-cyan-500 text-zinc-950',
  },
] as const;

export default function LeaderboardBoard({ entries, currentUsername }: LeaderboardBoardProps) {
  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [affiliationFilter, setAffiliationFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [skillFilter, setSkillFilter] = useState('');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q');
    if (q) setSearch(q);
  }, []);

  const topThree = entries.slice(0, 3);

  const zonesPresent = useMemo(() => {
    const used = new Set(entries.map((e) => e.zone?.trim()).filter(Boolean) as string[]);
    return KARAWANG_ZONES.filter((z) => used.has(z));
  }, [entries]);

  const affiliationsPresent = useMemo(() => {
    const used = new Set(entries.map((e) => e.affiliation).filter(Boolean) as string[]);
    return MEMBER_AFFILIATIONS.filter((a) => used.has(a.key));
  }, [entries]);

  const topSkills = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of entries) {
      for (const s of parseSkills(e.skills)) {
        counts.set(s, (counts.get(s) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([name]) => name);
  }, [entries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sk = skillFilter.trim().toLowerCase();
    return entries.filter((entry) => {
      if (zoneFilter !== 'all' && (entry.zone?.trim() || 'Karawang') !== zoneFilter) {
        return false;
      }
      if (affiliationFilter !== 'all' && entry.affiliation !== affiliationFilter) {
        return false;
      }
      if (availabilityFilter !== 'all' && (entry.availability || '') !== availabilityFilter) {
        return false;
      }
      if (sk) {
        const entrySkills = parseSkills(entry.skills).map((s) => s.toLowerCase());
        if (!entrySkills.includes(sk)) return false;
      }
      if (!q) return true;
      return (
        entry.username.toLowerCase().includes(q) ||
        (entry.name || '').toLowerCase().includes(q) ||
        (entry.role || '').toLowerCase().includes(q) ||
        (entry.skills || '').toLowerCase().includes(q)
      );
    });
  }, [entries, search, zoneFilter, affiliationFilter, availabilityFilter, skillFilter]);

  return (
    <div className="space-y-12">
      {/* Top 3 Active Builders Podium */}
      <section>
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
            <Trophy className="h-3.5 w-3.5 text-amber-500" />
            PODIUM // TOP ACTIVE BUILDERS
          </div>
          <span className="font-mono text-xs text-zinc-500">{entries.length} developer terdaftar</span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
          {[0, 1, 2].map((slotIdx) => {
            const entry = topThree[slotIdx];
            const style = PODIUM_STYLES[slotIdx];

            if (!entry) {
              return (
                <div
                  key={`empty-${slotIdx}`}
                  className="flex flex-col justify-between rounded-2xl border border-dashed border-zinc-300 bg-white/50 p-6 dark:border-white/10 dark:bg-zinc-950/40"
                >
                  <div>
                    <span className="inline-flex rounded-md bg-zinc-200 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-600 dark:bg-white/5 dark:text-zinc-400">
                      RANK #{String(slotIdx + 1).padStart(2, '0')} // OPEN SLOT
                    </span>
                    <p className="mt-4 font-mono text-sm font-bold text-zinc-800 dark:text-zinc-200">
                      Posisi #{slotIdx + 1} Menunggu Builder
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      Login GitHub, lengkapi profil, dan kirim project di Showcase untuk klaim posisi podium ini.
                    </p>
                  </div>
                  <a
                    href="/api/auth/login"
                    className="mt-6 inline-flex items-center font-mono text-xs font-bold uppercase tracking-wider text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    Gabung Sekarang →
                  </a>
                </div>
              );
            }

            const code = formatMemberCode(entry.id);
            const tier = getMemberTier(entry.id);
            const affiliationMeta = getMemberAffiliation(entry.affiliation);
            const isSelf = currentUsername?.toLowerCase() === entry.username.toLowerCase();

            return (
              <a
                key={entry.id}
                href={`/u/${entry.username}`}
                className={`group flex flex-col justify-between rounded-2xl border p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 ${style.border}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 font-mono text-[10px] font-black tracking-wider ${style.pill}`}>
                      {slotIdx === 0 ? <Crown className="h-3 w-3" /> : <Award className="h-3 w-3" />}
                      {style.badge}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                      {code}
                    </span>
                  </div>

                  <div className="mt-5 flex items-center gap-3.5">
                    <img
                      src={entry.avatar_url || `https://github.com/${entry.username}.png`}
                      alt={entry.name || entry.username}
                      width="52"
                      height="52"
                      className="h-14 w-14 shrink-0 rounded-xl border border-zinc-200 object-cover dark:border-white/15"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="truncate text-lg font-black tracking-tight text-zinc-950 group-hover:text-emerald-600 dark:text-zinc-50 dark:group-hover:text-emerald-400 transition-colors">
                          {entry.name || entry.username}
                        </h2>
                        {affiliationMeta && (
                          <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${affiliationMeta.pillClass}`}>
                            {affiliationMeta.shortLabel}
                          </span>
                        )}
                        {isSelf && (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                            YOU
                          </span>
                        )}
                      </div>
                      <p className="truncate font-mono text-xs text-emerald-600 dark:text-emerald-400">
                        @{entry.username}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                        {entry.role || tier.shortLabel} · {entry.zone || 'Karawang'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-2 border-t border-zinc-200/80 pt-4 font-mono dark:border-white/10">
                  <div>
                    <p className="text-[9.5px] uppercase text-zinc-500">Skor</p>
                    <p className="mt-0.5 text-base font-black text-zinc-950 dark:text-zinc-50">
                      {entry.score}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9.5px] uppercase text-zinc-500">Karya</p>
                    <p className="mt-0.5 text-base font-bold text-emerald-600 dark:text-emerald-400">
                      {entry.project_count}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9.5px] uppercase text-zinc-500">Upvotes</p>
                    <p className="mt-0.5 text-base font-bold text-amber-600 dark:text-amber-400">
                      ▲ {entry.upvotes_received}
                    </p>
                  </div>
                </div>
                {entry.referral_count > 0 && (
                  <p className="mt-2 font-mono text-[10px] text-cyan-700 dark:text-cyan-300">
                    +{entry.referral_points} PTS dari {entry.referral_count} referral ({entry.completed_referral_count} profil lengkap)
                  </p>
                )}
              </a>
            );
          })}
        </div>
      </section>

      {/* Full Searchable Developer Directory & Rankings */}
      <section className="border-t border-zinc-200 pt-10 dark:border-white/10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
              DIRECTORY // SEMUA DEVELOPER
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
              Peringkat Keaktifan Anggota
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <select
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value)}
                aria-label="Filter status ketersediaan builder"
                className="h-10 rounded-lg border border-zinc-300 bg-white px-3 font-mono text-xs text-zinc-800 focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <option value="all">Semua Availability</option>
                {MEMBER_AVAILABILITIES.map((av) => (
                  <option key={av.key} value={av.key}>
                    {av.label}
                  </option>
                ))}
              </select>
            </div>

            {affiliationsPresent.length > 0 && (
              <div className="relative">
                <select
                  value={affiliationFilter}
                  onChange={(e) => setAffiliationFilter(e.target.value)}
                  aria-label="Filter status keterhubungan Karawang"
                  className="h-10 rounded-lg border border-zinc-300 bg-white px-3 font-mono text-xs text-zinc-800 focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <option value="all">Semua Status</option>
                  {affiliationsPresent.map((a) => (
                    <option key={a.key} value={a.key}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {zonesPresent.length > 1 && (
              <div className="relative">
                <select
                  value={zoneFilter}
                  onChange={(e) => setZoneFilter(e.target.value)}
                  aria-label="Filter zona Karawang"
                  className="h-10 rounded-lg border border-zinc-300 bg-white px-3 font-mono text-xs text-zinc-800 focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <option value="all">Semua Zona</option>
                  {zonesPresent.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, @handle, skill..."
                className="pl-9 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Quick Top Skill Chips */}
        {topSkills.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Skill Populer:
            </span>
            {topSkills.map((sk) => {
              const active = skillFilter.toLowerCase() === sk.toLowerCase();
              return (
                <button
                  key={sk}
                  type="button"
                  onClick={() => setSkillFilter(active ? '' : sk)}
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold transition-colors ${
                    active
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-zinc-200 bg-white/80 text-zinc-600 hover:border-emerald-500/50 dark:border-white/10 dark:bg-zinc-950/60 dark:text-zinc-400'
                  }`}
                >
                  {sk}
                </button>
              );
            })}
            {skillFilter && (
              <button
                type="button"
                onClick={() => setSkillFilter('')}
                className="font-mono text-[10px] text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                Reset ×
              </button>
            )}
          </div>
        )}

        <div className="mt-6 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center font-mono text-xs text-zinc-500 dark:border-white/10">
              TIDAK ADA DEVELOPER YANG COCOK DENGAN FILTER.
            </div>
          ) : (
            filtered.map((entry) => {
              const skills = parseSkills(entry.skills).slice(0, 4);
              const num = formatMemberNumber(entry.id);
              const affiliationMeta = getMemberAffiliation(entry.affiliation);
              const availabilityMeta = getMemberAvailability(entry.availability);
              const isSelf = currentUsername?.toLowerCase() === entry.username.toLowerCase();

              return (
                <a
                  key={entry.id}
                  href={`/u/${entry.username}`}
                  className="group flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white/95 p-4 shadow-sm transition-all hover:border-emerald-500/50 dark:border-white/10 dark:bg-zinc-950/90 dark:shadow-none dark:hover:border-emerald-400/50 sm:flex-row sm:items-center sm:px-6"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-black ${
                        entry.builder_rank === 1
                          ? 'bg-amber-500 text-zinc-950'
                          : entry.builder_rank <= 3
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-zinc-100 text-zinc-600 dark:bg-white/5 dark:text-zinc-400'
                      }`}
                    >
                      #{String(entry.builder_rank).padStart(2, '0')}
                    </span>

                    <img
                      src={entry.avatar_url || `https://github.com/${entry.username}.png`}
                      alt={entry.name || entry.username}
                      width="44"
                      height="44"
                      className="h-11 w-11 shrink-0 rounded-full border border-zinc-200 object-cover dark:border-white/15"
                    />

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-bold text-zinc-950 group-hover:text-emerald-600 dark:text-zinc-50 dark:group-hover:text-emerald-400 transition-colors">
                          {entry.name || entry.username}
                        </span>
                        <span className="font-mono text-xs text-zinc-500">@{entry.username}</span>
                        <span className="rounded border border-zinc-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-600 dark:border-white/10 dark:text-zinc-400">
                          {num}
                        </span>
                        {affiliationMeta && (
                          <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${affiliationMeta.pillClass}`}>
                            {affiliationMeta.shortLabel}
                          </span>
                        )}
                        {availabilityMeta && (
                          <span
                            title={availabilityMeta.description}
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${availabilityMeta.pillClass}`}
                          >
                            {availabilityMeta.shortLabel}
                          </span>
                        )}
                        {isSelf && (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            YOU
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-emerald-500" />
                          {entry.role || 'Developer'} · {entry.zone || 'Karawang'}
                        </span>
                        {skills.length > 0 && (
                          <span className="hidden font-mono text-[10px] text-zinc-500 sm:inline">
                            [{skills.join(' · ')}]
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-5 border-t border-zinc-100 pt-3 font-mono sm:border-t-0 sm:pt-0 dark:border-white/5">
                    <div className="flex items-center gap-4 text-xs">
                      <span className="text-zinc-600 dark:text-zinc-400">
                        <strong className="text-zinc-950 dark:text-zinc-100">{entry.project_count}</strong> karya
                      </span>
                      <span className="text-zinc-600 dark:text-zinc-400">
                        ▲ <strong className="text-zinc-950 dark:text-zinc-100">{entry.upvotes_received}</strong>
                      </span>
                      {entry.referral_count > 0 && (
                        <span className="hidden text-cyan-700 dark:text-cyan-300 sm:inline">
                          <strong>{entry.referral_count}</strong> ref
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-black text-emerald-700 dark:text-emerald-300">
                        <Zap className="h-3 w-3" />
                        {entry.score} PTS
                      </span>
                    </div>

                    <ArrowUpRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-500" />
                  </div>
                </a>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
