import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  FolderGit2,
  KeyRound,
  Link2,
  Loader2,
  MapPin,
  Save,
  User,
  Users,
} from 'lucide-react';
import type { MemberProfile, ProjectPageRecord, RankedProjectItem } from '../lib/db';
import {
  BUILDER_VIBE_PRESETS,
  getKarawangCodingShift,
  getMemberAffiliation,
  getMemberAvailability,
  KARAWANG_ZONES,
  MEMBER_AFFILIATIONS,
  MEMBER_AVAILABILITIES,
  REFERRAL_MAX_POINTS,
  REFERRAL_PROFILE_BONUS_POINTS,
  REFERRAL_SIGNUP_POINTS,
  type MemberAffiliationKey,
  type MemberAvailabilityKey,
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

const TABS: ReadonlyArray<{ id: SettingsTabKey; label: string }> = [
  { id: 'profile', label: 'Edit Profil' },
  { id: 'projects', label: 'Projects & /p/' },
  { id: 'api-keys', label: 'API Keys' },
  { id: 'community', label: 'Discord & Invite' },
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
  // Master-detail state: null = clean list view, number = focused single-project editor
  const [editingProjectId, setEditingProjectId] = useState<number | null>(initialProjectId);
  const [showBadges, setShowBadges] = useState(false);

  // Selected project info form state
  const editingProject = projects.find((p) => p.id === editingProjectId) ?? null;
  const [projTopic, setProjTopic] = useState<ShowcaseTopicId>('other');
  const [projLiveUrl, setProjLiveUrl] = useState('');
  const [projCollabOpen, setProjCollabOpen] = useState(false);
  const [projCollabRoles, setProjCollabRoles] = useState('');
  const [projCollabNote, setProjCollabNote] = useState('');
  const [savingProjInfo, setSavingProjInfo] = useState(false);
  const [projInfoMsg, setProjInfoMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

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
  const [availability, setAvailability] = useState<MemberAvailabilityKey | ''>(
    () => getMemberAvailability(member.availability)?.key ?? ''
  );
  const autoShift = getKarawangCodingShift();

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  useEffect(() => {
    if (!editingProject) return;
    setProjTopic(editingProject.topic);
    setProjLiveUrl(editingProject.live_url || '');
    setProjCollabOpen(Number(editingProject.collab_open ?? 0) === 1);
    setProjCollabRoles(editingProject.collab_roles || '');
    setProjCollabNote(editingProject.collab_note || '');
    setProjInfoMsg(null);
  }, [editingProject?.id]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlTab = params.get('tab');
    if (urlTab === 'profile' || urlTab === 'projects' || urlTab === 'api-keys' || urlTab === 'community') {
      setTab(urlTab);
    }
    const pid = Number(params.get('projectId'));
    if (Number.isInteger(pid) && pid > 0) {
      setEditingProjectId(pid);
    }
  }, []);

  const switchTab = (next: SettingsTabKey) => {
    setTab(next);
    if (next !== 'projects') {
      setEditingProjectId(null);
    }
    const url = new URL(window.location.href);
    url.searchParams.set('tab', next);
    if (next !== 'projects') url.searchParams.delete('projectId');
    window.history.replaceState({}, '', `${url.pathname}${url.search}`);
  };

  const openProjectEditor = (projectId: number | null) => {
    setEditingProjectId(projectId);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'projects');
    if (projectId) url.searchParams.set('projectId', String(projectId));
    else url.searchParams.delete('projectId');
    window.history.replaceState({}, '', `${url.pathname}${url.search}`);
  };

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
          availability,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Gagal menyimpan profil.');
      }
      setProfileMsg({ type: 'ok', text: 'Profil & link sosial berhasil disimpan.' });
    } catch (err) {
      setProfileMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveProjectInfo = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingProject || savingProjInfo) return;
    setSavingProjInfo(true);
    setProjInfoMsg(null);
    try {
      const res = await fetch('/api/projects/topic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: editingProject.id,
          topic: projTopic,
          liveUrl: projLiveUrl,
          collabOpen: projCollabOpen,
          collabRoles: projCollabRoles,
          collabNote: projCollabNote,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        topic?: ShowcaseTopicId;
        liveUrl?: string | null;
        collabOpen?: boolean;
        collabRoles?: string | null;
        collabNote?: string | null;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Gagal menyimpan info project.');
      }
      setProjects((prev) =>
        prev.map((p) =>
          p.id === editingProject.id
            ? {
                ...p,
                topic: json.topic ?? projTopic,
                live_url: json.liveUrl !== undefined ? json.liveUrl : projLiveUrl || null,
                collab_open: json.collabOpen ? 1 : 0,
                collab_roles: json.collabRoles !== undefined ? json.collabRoles : projCollabRoles || null,
                collab_note: json.collabNote !== undefined ? json.collabNote : projCollabNote || null,
              }
            : p
        )
      );
      setProjInfoMsg({ type: 'ok', text: 'Info Showcase & Open Collab tersimpan.' });
    } catch (err) {
      setProjInfoMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan info project.',
      });
    } finally {
      setSavingProjInfo(false);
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
    if (id === 'profile') return <User className="h-3.5 w-3.5" />;
    if (id === 'projects') return <FolderGit2 className="h-3.5 w-3.5" />;
    if (id === 'api-keys') return <KeyRound className="h-3.5 w-3.5" />;
    return <Users className="h-3.5 w-3.5" />;
  };

  return (
    <div className="mt-6 space-y-6">
      {/* Horizontal Top Tabs */}
      <div
        role="tablist"
        aria-label="Menu pengaturan akun"
        className="flex flex-wrap items-center gap-2 border-b border-zinc-200 pb-4 dark:border-white/10"
      >
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 font-mono text-xs font-bold transition-colors ${
                active
                  ? 'border-zinc-950 bg-zinc-950 text-emerald-400 dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                  : 'border-zinc-200 bg-white/80 text-zinc-700 hover:border-emerald-500/50 dark:border-white/10 dark:bg-zinc-950/70 dark:text-zinc-300'
              }`}
            >
              {tabIcon(item.id)}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Edit Profil (3 jelas kotak) */}
      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="space-y-5">
          {/* Card 1: Identitas & Domisili */}
          <Card className="border-zinc-200 p-6 shadow-sm dark:border-white/10">
            <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              1. Identitas &amp; Domisili
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Keterhubungan dengan Karawang
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {MEMBER_AFFILIATIONS.map((item) => {
                    const active = affiliation === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleSelectAffiliation(item.key)}
                        className={`rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                          active
                            ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                            : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-400 dark:border-white/10 dark:bg-zinc-900/50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{item.label}</span>
                          {active && <Check className="h-3.5 w-3.5 text-emerald-500" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Role / Pekerjaan
                </label>
                <Input
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  maxLength={60}
                  placeholder="Software Engineer, IoT Builder"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  <MapPin className="h-3 w-3 text-emerald-500" />
                  Zona / Kecamatan
                </label>
                <select
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-100"
                >
                  {KARAWANG_ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Skills / Tech Stack (pisahkan dengan koma)
                </label>
                <Input
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  maxLength={140}
                  placeholder="TypeScript, Go, Rust, Astro, Cloudflare"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Bio Singkat
                </label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={220}
                  placeholder="Ceritakan singkat fokus atau karya kamu..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-100"
                />
              </div>
            </div>
          </Card>

          {/* Card 2: Portfolio & Sosmed */}
          <Card className="border-zinc-200 p-6 shadow-sm dark:border-white/10">
            <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              2. Link Portfolio &amp; Sosmed
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Tampil sebagai ikon rapi di sebelah nama pada halaman profilmu. Kosongkan yang tidak dipakai.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Website / Portfolio
                </label>
                <Input
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  maxLength={200}
                  placeholder="domainkamu.dev atau https://domainkamu.dev"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  LinkedIn
                </label>
                <Input
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  maxLength={200}
                  placeholder="in/username atau https://linkedin.com/in/username"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  X / Twitter
                </label>
                <Input
                  value={xUrl}
                  onChange={(e) => setXUrl(e.target.value)}
                  maxLength={200}
                  placeholder="@username"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Instagram
                </label>
                <Input
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  maxLength={200}
                  placeholder="@username"
                />
              </div>
            </div>
          </Card>

          {/* Card 3: Availability & Status Vibe */}
          <Card className="border-zinc-200 p-6 shadow-sm dark:border-white/10">
            <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              3. Availability &amp; Status Vibe
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Tampilkan status kesediaanmu di direktori talenta KarawangDev (opsional).
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setAvailability('')}
                className={`rounded-full border px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
                  availability === ''
                    ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white/40 dark:bg-white/15'
                    : 'border-zinc-200 text-zinc-600 hover:border-emerald-500/50 dark:border-white/10 dark:text-zinc-400'
                }`}
              >
                Tidak Ditampilkan
              </button>
              {MEMBER_AVAILABILITIES.map((av) => {
                const active = availability === av.key;
                return (
                  <button
                    key={av.key}
                    type="button"
                    title={av.description}
                    onClick={() => setAvailability(active ? '' : av.key)}
                    className={`rounded-full border px-3 py-1 font-mono text-[11px] font-bold transition-colors ${
                      active
                        ? av.pillClass
                        : 'border-zinc-200 text-zinc-600 hover:border-emerald-500/50 dark:border-white/10 dark:text-zinc-400'
                    }`}
                  >
                    {av.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 border-t border-zinc-200 pt-4 dark:border-white/10">
              <p className="text-xs text-zinc-500">
                Status vibe santai atau biarkan otomatis mengikuti jam shift WIB ({autoShift.label}).
              </p>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setVibe('')}
                className={`rounded-full border px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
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
                    className={`rounded-full border px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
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
            <div className="mt-3 max-w-md">
              <Input
                value={vibe}
                onChange={(e) => setVibe(e.target.value)}
                maxLength={40}
                placeholder="Atau ketik status singkat kamu sendiri..."
              />
            </div>

            {profileMsg && (
              <div
                className={`mt-4 rounded-xl border px-4 py-2.5 font-mono text-xs ${
                  profileMsg.type === 'ok'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                }`}
              >
                {profileMsg.text}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 dark:border-white/10">
              <a
                href={`/u/${encodeURIComponent(member.username)}`}
                className="font-mono text-xs text-zinc-500 hover:text-emerald-600 hover:underline dark:hover:text-emerald-400"
              >
                Lihat hasil di /u/{member.username} →
              </a>
              <Button type="submit" disabled={savingProfile} className="gap-2 rounded-full px-6">
                {savingProfile ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Simpan Profil
              </Button>
            </div>
          </Card>
        </form>
      )}

      {/* TAB 2: Projects & /p/ Landing (Master-Detail, bukan numpuk!) */}
      {tab === 'projects' && (
        <div className="space-y-5">
          {!editingProject ? (
            <>
              <Card className="border-zinc-200 p-6 shadow-sm dark:border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-white/10">
                  <div>
                    <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                      Pilih Project untuk Diatur
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Ubah kategori, pasang link web eksternal, atau klaim landing page `/p/nama-project`.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {projects.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowBadges((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-2 font-mono text-[11px] font-semibold text-zinc-700 hover:border-emerald-500/50 dark:border-white/15 dark:text-zinc-300"
                      >
                        <Award className="h-3.5 w-3.5 text-amber-500" />
                        {showBadges ? 'Tutup Badge README' : 'Ambil Badge README'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new CustomEvent('repo-picker:open'))}
                      className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-4 py-2 font-mono text-xs font-bold uppercase text-white hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950"
                    >
                      + Pamerkan Project
                    </button>
                  </div>
                </div>

                {projects.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-zinc-300 p-10 text-center font-mono text-xs text-zinc-500 dark:border-white/10">
                    Belum ada project di Showcase. Klik &ldquo;+ Pamerkan Project&rdquo; untuk memilih repo GitHub.
                  </div>
                ) : (
                  <div className="mt-4 divide-y divide-zinc-200 dark:divide-white/10">
                    {projects.map((proj) => {
                      const page = pagesByProject.get(proj.id);
                      const topicMeta = getShowcaseTopicMeta(proj.topic);
                      return (
                        <div
                          key={proj.id}
                          className="flex flex-col justify-between gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-sm font-bold text-zinc-950 dark:text-zinc-50">
                                {proj.name}
                              </span>
                              <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${topicMeta.badgeClass}`}>
                                {topicMeta.label}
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
                              {proj.live_url && (
                                <span className="rounded-full border border-zinc-200 px-2 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-white/10">
                                  Live URL aktif
                                </span>
                              )}
                            </div>
                            <p className="truncate text-xs text-zinc-500">{proj.description}</p>
                          </div>

                          <button
                            type="button"
                            onClick={() => openProjectEditor(proj.id)}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-4 py-2 font-mono text-xs font-bold text-zinc-800 transition-colors hover:border-emerald-500/60 hover:text-emerald-700 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:text-emerald-300"
                          >
                            <span>{page ? 'Atur Project & /p/' : 'Atur / Klaim /p/'}</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              {showBadges && projects.length > 0 && (
                <ReadmeKit
                  username={member.username}
                  origin={origin}
                  memberCode={memberCode}
                  showcaseProjects={readmeItems}
                />
              )}
            </>
          ) : (
            <div className="space-y-5">
              {/* Back bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => openProjectEditor(null)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 font-mono text-xs font-semibold text-zinc-700 hover:border-emerald-500/50 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Kembali ke Daftar Project
                </button>
                <span className="font-mono text-xs text-zinc-500">
                  Mengedit: <strong className="text-zinc-900 dark:text-zinc-100">{editingProject.name}</strong>
                </span>
              </div>

              {/* Card A: Showcase Info (Category & External Live URL) */}
              <Card className="border-zinc-200 p-6 shadow-sm dark:border-white/10">
                <form onSubmit={handleSaveProjectInfo} className="space-y-4">
                  <div className="border-b border-zinc-200 pb-3 dark:border-white/10">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
                      INFO SHOWCASE
                    </span>
                    <p className="mt-1 text-xs text-zinc-500">
                      Kategori di direktori `/showcase` dan link web eksternal (opsional kalau sudah punya domain/demo sendiri).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                        Kategori Showcase
                      </label>
                      <select
                        value={projTopic}
                        onChange={(e) => setProjTopic(e.target.value as ShowcaseTopicId)}
                        className="flex h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-100"
                      >
                        {SHOWCASE_TOPICS.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                        <Link2 className="h-3 w-3 text-emerald-500" />
                        Web Live Eksternal (opsional)
                      </label>
                      <Input
                        value={projLiveUrl}
                        onChange={(e) => setProjLiveUrl(e.target.value)}
                        maxLength={200}
                        placeholder="https://app-kamu.pages.dev (kosongkan jika pakai /p/)"
                      />
                    </div>
                  </div>

                  {/* Open Collab Toggle & Details */}
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.05] p-4 space-y-3">
                    <label className="inline-flex cursor-pointer items-center gap-2.5 font-mono text-xs font-bold text-amber-800 dark:text-amber-300">
                      <input
                        type="checkbox"
                        checked={projCollabOpen}
                        onChange={(e) => setProjCollabOpen(e.target.checked)}
                        className="h-4 w-4 rounded border-amber-400 accent-amber-500"
                      />
                      <span>Looking for Collaborators (Tampilkan Badge Open Collab di /showcase &amp; /p/)</span>
                    </label>
                    {projCollabOpen && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                            Role yang Dicari (pisahkan koma)
                          </label>
                          <Input
                            value={projCollabRoles}
                            onChange={(e) => setProjCollabRoles(e.target.value)}
                            maxLength={100}
                            placeholder="UI/UX, React, IoT Engineer"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                            Catatan Singkat Kolaborasi
                          </label>
                          <Input
                            value={projCollabNote}
                            onChange={(e) => setProjCollabNote(e.target.value)}
                            maxLength={200}
                            placeholder="Cari partner buat hackathon / side project"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {projInfoMsg && (
                    <div
                      className={`rounded-xl border px-4 py-2 font-mono text-xs ${
                        projInfoMsg.type === 'ok'
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {projInfoMsg.text}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <Button type="submit" disabled={savingProjInfo} className="gap-2 rounded-full px-5">
                      {savingProjInfo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                      Simpan Info Showcase
                    </Button>
                  </div>
                </form>
              </Card>

              {/* Card B: Hosted Landing Page (/p/slug) */}
              <ProjectLandingStudio
                origin={origin}
                projects={projects}
                initialPages={initialPages}
                initialProjectId={editingProject.id}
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
            </div>
          )}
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
  );
}
