import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FolderGit2,
  KeyRound,
  Loader2,
  MapPin,
  Save,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import type { MemberProfile, ProjectPageRecord, RankedProjectItem } from '../lib/db';
import {
  BUILDER_VIBE_PRESETS,
  getKarawangCodingShift,
  getMemberAffiliation,
  KARAWANG_ZONES,
  MEMBER_AFFILIATIONS,
  REFERRAL_MAX_POINTS,
  REFERRAL_PROFILE_BONUS_POINTS,
  REFERRAL_SIGNUP_POINTS,
  type MemberAffiliationKey,
} from '../lib/member';
import { getShowcaseTopicMeta, SHOWCASE_TOPICS, type ShowcaseTopicId } from '../lib/showcase';
import ApiKeysManager from './ApiKeysManager';
import ProjectLandingStudio from './ProjectLandingStudio';
import ReadmeKit from './ReadmeKit';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';

export type SettingsTabKey = 'profile' | 'projects' | 'api-keys' | 'community';

interface SettingsConsoleProps {
  origin: string;
  member: MemberProfile;
  memberCode: string;
  projects: RankedProjectItem[];
  initialPages: ProjectPageRecord[];
  referralStats: {
    referralCount: number;
    completedReferralCount: number;
    referralPoints: number;
  };
  initialTab?: SettingsTabKey;
  initialProjectId?: number | null;
}

const TABS: ReadonlyArray<{
  id: SettingsTabKey;
  label: string;
  hint: string;
}> = [
  { id: 'profile', label: 'Profil & Sosmed', hint: 'Identitas, bio, sosmed, & vibe' },
  { id: 'projects', label: 'Projects & /p/', hint: 'Kategori, landing page, & badge' },
  { id: 'api-keys', label: 'API Keys', hint: 'Open Karawang & Kara AI' },
  { id: 'community', label: 'Komunitas & Invite', hint: 'Discord & referral points' },
];

export default function SettingsConsole({
  origin,
  member,
  memberCode,
  projects: initialProjects,
  initialPages,
  referralStats,
  initialTab = 'profile',
  initialProjectId = null,
}: SettingsConsoleProps) {
  const [tab, setTab] = useState<SettingsTabKey>(initialTab);
  const [projects, setProjects] = useState<RankedProjectItem[]>(initialProjects);
  const [pagesByProject, setPagesByProject] = useState<Map<number, ProjectPageRecord>>(
    () => new Map(initialPages.map((p) => [p.project_id, p]))
  );
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(
    () => initialProjectId ?? initialProjects[0]?.id ?? null
  );

  // Profile form state
  const [role, setRole] = useState(member.role || '');
  const [affiliation, setAffiliation] = useState<MemberAffiliationKey | null>(
    () => getMemberAffiliation(member.affiliation)?.key ?? null
  );
  const [zone, setZone] = useState(member.zone || 'Karawang');
  const [bio, setBio] = useState(member.bio || '');
  const [skills, setSkills] = useState(member.skills || '');
  const [websiteUrl, setWebsiteUrl] = useState(member.website_url || '');
  const [linkedinUrl, setLinkedinUrl] = useState(member.linkedin_url || '');
  const [xUrl, setXUrl] = useState(member.x_url || '');
  const [instagramUrl, setInstagramUrl] = useState(member.instagram_url || '');
  const [vibe, setVibe] = useState(member.vibe || '');
  const autoShift = getKarawangCodingShift();

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [topicBusyId, setTopicBusyId] = useState<number | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  const switchTab = (next: SettingsTabKey) => {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', next);
    if (next !== 'projects') url.searchParams.delete('projectId');
    window.history.replaceState({}, '', `${url.pathname}${url.search}`);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlTab = params.get('tab');
    if (urlTab === 'profile' || urlTab === 'projects' || urlTab === 'api-keys' || urlTab === 'community') {
      setTab(urlTab);
    }
    const pid = Number(params.get('projectId'));
    if (Number.isInteger(pid) && pid > 0) {
      setSelectedProjectId(pid);
    }
  }, []);

  const handleSelectAffiliation = (key: MemberAffiliationKey) => {
    if (affiliation === key) {
      setAffiliation(null);
      return;
    }
    setAffiliation(key);
    const meta = MEMBER_AFFILIATIONS.find((item) => item.key === key);
    if (!meta) return;
    if (key === 'remote') {
      setZone('Luar Karawang');
    } else if (zone === 'Luar Karawang' || !zone) {
      setZone(meta.defaultZone);
    }
  };

  const handleSaveProfile = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          zone,
          affiliation,
          bio,
          skills,
          website_url: websiteUrl,
          linkedin_url: linkedinUrl,
          x_url: xUrl,
          instagram_url: instagramUrl,
          vibe,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Gagal menyimpan profil.');
      }
      setProfileMsg({ type: 'ok', text: 'Profil & tautan sosial berhasil disimpan!' });
    } catch (err) {
      setProfileMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleTopicChange = async (projectId: number, nextTopic: ShowcaseTopicId) => {
    setTopicBusyId(projectId);
    try {
      const res = await fetch('/api/projects/topic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, topic: nextTopic }),
      });
      if (res.ok) {
        setProjects((prev) =>
          prev.map((p) => (p.id === projectId ? { ...p, topic: nextTopic } : p))
        );
      }
    } finally {
      setTopicBusyId(null);
    }
  };

  const inviteUrl = `${origin}/join/${encodeURIComponent(member.username)}`;

  const readmeItems = projects.map((p) => ({
    name: p.name,
    slug: p.slug,
    rank: p.rank,
    upvotes: p.upvotes,
  }));

  const tabIcon = (id: SettingsTabKey) => {
    if (id === 'profile') return <User className="h-4 w-4 shrink-0" />;
    if (id === 'projects') return <FolderGit2 className="h-4 w-4 shrink-0" />;
    if (id === 'api-keys') return <KeyRound className="h-4 w-4 shrink-0" />;
    return <Users className="h-4 w-4 shrink-0" />;
  };

  return (
    <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Navigation Sidebar / Mobile Pills */}
      <aside className="lg:col-span-3">
        <div className="flex flex-wrap gap-2 lg:flex-col">
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all ${
                  active
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 shadow-sm dark:border-emerald-400/40 dark:text-emerald-300'
                    : 'border-zinc-200 bg-white/80 text-zinc-700 hover:border-zinc-300 hover:bg-white dark:border-white/10 dark:bg-zinc-950/70 dark:text-zinc-300 dark:hover:border-white/20'
                }`}
              >
                {tabIcon(item.id)}
                <div className="min-w-0">
                  <p className="font-mono text-xs font-bold">{item.label}</p>
                  <p className="hidden truncate text-[11px] opacity-70 lg:block">{item.hint}</p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 space-y-6 lg:col-span-9">
        {/* TAB 1: Profile & Socials */}
        {tab === 'profile' && (
          <Card className="border-zinc-200 p-6 shadow-sm dark:border-white/10 sm:p-8">
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-4 dark:border-white/10">
                <div>
                  <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
                    Profil &amp; Tautan Sosial
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Atur biodata developer pass dan link portfolio yang tampil di `/u/{member.username}`.
                  </p>
                </div>
                <a
                  href={`/u/${encodeURIComponent(member.username)}`}
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-300 px-3 py-1 font-mono text-[11px] font-semibold text-zinc-700 hover:border-emerald-500/50 dark:border-white/15 dark:text-zinc-300"
                >
                  Lihat Profil <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              {/* Affiliation */}
              <div>
                <label className="mb-2 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Status Keterhubungan Karawang
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {MEMBER_AFFILIATIONS.map((item) => {
                    const active = affiliation === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleSelectAffiliation(item.key)}
                        className={`rounded-xl border p-3 text-left transition-all ${
                          active
                            ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                            : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-400 dark:border-white/10 dark:bg-zinc-900/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            {item.shortLabel}
                          </span>
                          {active && <Check className="h-3.5 w-3.5 text-emerald-500" />}
                        </div>
                        <p className="mt-1 text-xs font-bold text-zinc-900 dark:text-zinc-100">{item.label}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    Role / Fokus Utama
                  </label>
                  <Input
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    maxLength={60}
                    placeholder="Fullstack Engineer, IoT Builder"
                  />
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    <MapPin className="h-3 w-3 text-emerald-500" />
                    Zona / Kecamatan Karawang
                  </label>
                  <select
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-100"
                  >
                    {KARAWANG_ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    Tech Stack / Skills (pisahkan koma)
                  </label>
                  <Input
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    maxLength={140}
                    placeholder="TypeScript, Go, Rust, Astro, Cloudflare"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    Portfolio / Website URL
                  </label>
                  <Input
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    maxLength={200}
                    placeholder="https://domainkamu.dev atau domainkamu.dev"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    LinkedIn
                  </label>
                  <Input
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    maxLength={200}
                    placeholder="https://linkedin.com/in/username atau in/username"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    X / Twitter
                  </label>
                  <Input
                    value={xUrl}
                    onChange={(e) => setXUrl(e.target.value)}
                    maxLength={200}
                    placeholder="@username atau https://x.com/username"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    Instagram
                  </label>
                  <Input
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                    maxLength={200}
                    placeholder="@username atau https://instagram.com/username"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    Status / Vibe Builder (kosongkan untuk Auto {autoShift.label})
                  </label>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setVibe('')}
                      className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                        !vibe.trim()
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-zinc-200 text-zinc-600 hover:border-emerald-500/50 dark:border-white/10 dark:text-zinc-400'
                      }`}
                    >
                      Auto ({autoShift.label})
                    </button>
                    {BUILDER_VIBE_PRESETS.map((preset) => {
                      const active = vibe.trim() === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setVibe(active ? '' : preset)}
                          className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                            active
                              ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'border-zinc-200 text-zinc-600 hover:border-amber-500/50 dark:border-white/10 dark:text-zinc-400'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                  <Input
                    value={vibe}
                    onChange={(e) => setVibe(e.target.value)}
                    maxLength={40}
                    placeholder="Atau ketik status singkat kamu sendiri..."
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    Bio Singkat
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={220}
                    placeholder="Ceritakan apa yang sedang kamu bangun atau eksplor di Karawang..."
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-100"
                  />
                </div>
              </div>

              {profileMsg && (
                <div
                  className={`rounded-xl border px-4 py-2.5 font-mono text-xs ${
                    profileMsg.type === 'ok'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {profileMsg.text}
                </div>
              )}

              <div className="flex justify-end border-t border-zinc-200 pt-4 dark:border-white/10">
                <Button type="submit" disabled={savingProfile} className="gap-2 rounded-full px-6">
                  {savingProfile ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  Simpan Profil
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* TAB 2: Projects, Categories, /p/ Landing & README Badges */}
        {tab === 'projects' && (
          <div className="space-y-6">
            <Card className="border-zinc-200 p-6 shadow-sm dark:border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-white/10">
                <div>
                  <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
                    Kelola Karya &amp; Klaim Landing Page `/p/`
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Atur kategori showcase atau klaim landing page `/p/nama-project` untuk setiap repo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('repo-picker:open'))}
                  className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-4 py-2 font-mono text-xs font-bold uppercase text-white hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950"
                >
                  + Pamerkan Project
                </button>
              </div>

              {projects.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-zinc-300 p-8 text-center font-mono text-xs text-zinc-500 dark:border-white/10">
                  Belum ada project di Showcase. Klik &ldquo;+ Pamerkan Project&rdquo; untuk menambahkan repo GitHub.
                </div>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {projects.map((proj) => {
                    const page = pagesByProject.get(proj.id);
                    const isSelected = selectedProjectId === proj.id;
                    const topicMeta = getShowcaseTopicMeta(proj.topic);
                    return (
                      <div
                        key={proj.id}
                        className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors sm:flex-row sm:items-center ${
                          isSelected
                            ? 'border-emerald-500/50 bg-emerald-500/[0.05] dark:border-emerald-400/40'
                            : 'border-zinc-200 bg-zinc-50/70 dark:border-white/10 dark:bg-zinc-900/50'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-bold text-zinc-950 dark:text-zinc-50">
                              {proj.name}
                            </span>
                            <span className="font-mono text-[10px] text-zinc-500">
                              #{String(proj.rank).padStart(2, '0')} · ▲ {proj.upvotes}
                            </span>
                            {page && (
                              <a
                                href={`/p/${encodeURIComponent(page.slug)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300"
                              >
                                /p/{page.slug} <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </div>
                          <p className="truncate text-xs text-zinc-500">{proj.description}</p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <select
                            aria-label={`Kategori ${proj.name}`}
                            disabled={topicBusyId === proj.id}
                            value={topicMeta.id}
                            onChange={(e) => void handleTopicChange(proj.id, e.target.value as ShowcaseTopicId)}
                            className="rounded-full border border-zinc-300 bg-white px-3 py-1 font-mono text-[11px] text-zinc-700 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-200"
                          >
                            {SHOWCASE_TOPICS.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProjectId(proj.id);
                              window.dispatchEvent(
                                new CustomEvent('kd-landing:open', { detail: { projectId: proj.id } })
                              );
                            }}
                            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-[11px] font-bold transition-colors ${
                              page
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
                                : 'border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300'
                            }`}
                          >
                            <Sparkles className="h-3 w-3" />
                            {page ? 'Edit /p/ Landing' : 'Klaim /p/ Landing'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {projects.length > 0 && (
              <ProjectLandingStudio
                origin={origin}
                projects={projects}
                initialPages={initialPages}
                initialProjectId={selectedProjectId}
                embedded={true}
                onPageChange={(projectId, page) => {
                  setPagesByProject((prev) => {
                    const next = new Map(prev);
                    if (page) next.set(projectId, page);
                    else next.delete(projectId);
                    return next;
                  });
                }}
              />
            )}

            <ReadmeKit
              username={member.username}
              origin={origin}
              memberCode={memberCode}
              showcaseProjects={readmeItems}
            />
          </div>
        )}

        {/* TAB 3: API Keys */}
        {tab === 'api-keys' && (
          <Card className="border-zinc-200 p-6 shadow-sm dark:border-white/10">
            <ApiKeysManager wrapperClass="space-y-4" />
          </Card>
        )}

        {/* TAB 4: Community & Invite */}
        {tab === 'community' && (
          <div className="space-y-4">
            <Card className="border-indigo-500/35 bg-indigo-500/[0.06] p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <span className="rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-300">
                    MEMBER-ONLY LOUNGE · {memberCode}
                  </span>
                  <h2 className="pt-1 text-base font-bold text-zinc-950 dark:text-zinc-50">
                    Discord Server Resmi KarawangDev
                  </h2>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300">
                    Diskusi arsitektur, cari partner ngoding/project Karawang, info lowongan lokal, dan voice stage meetup.
                  </p>
                </div>
                <a
                  href="/go/discord"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#5865F2] px-5 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-[#4752C4]"
                >
                  Gabung Discord ↗
                </a>
              </div>
            </Card>

            <Card className="border-emerald-500/35 bg-emerald-500/[0.06] p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                      REFERRAL · +{REFERRAL_SIGNUP_POINTS} + {REFERRAL_PROFILE_BONUS_POINTS} PTS
                    </span>
                    <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                      {referralStats.referralCount} diajak · {referralStats.completedReferralCount} profil lengkap · +{referralStats.referralPoints}/{REFERRAL_MAX_POINTS} PTS
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                    Undang Developer via Link Personalmu
                  </h2>
                  <code className="inline-block rounded bg-black/10 px-2 py-1 font-mono text-xs dark:bg-white/10">
                    {inviteUrl}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(inviteUrl);
                      setInviteCopied(true);
                      setTimeout(() => setInviteCopied(false), 1600);
                    } catch {}
                  }}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-zinc-950 px-5 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {inviteCopied ? 'Tersalin!' : 'Copy Invite Link'}
                </button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
