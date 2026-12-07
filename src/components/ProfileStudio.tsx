import React, { useEffect, useState } from 'react';
import {
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  MapPin,
  PencilLine,
  Save,
  Search,
  Star,
  X,
} from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { fetchMemberGithubRepos } from '../lib/github';
import {
  getMemberAffiliation,
  KARAWANG_ZONES,
  MEMBER_AFFILIATIONS,
  type FeaturedRepo,
  type MemberAffiliationKey,
} from '../lib/member';

interface ProfileStudioProps {
  username: string;
  initialRole: string;
  initialZone: string;
  initialAffiliation: string | null;
  initialBio: string;
  initialSkills: string;
  initialWebsiteUrl: string;
  initialCuratedRepos: FeaturedRepo[];
}

export default function ProfileStudio({
  username,
  initialRole,
  initialZone,
  initialAffiliation,
  initialBio,
  initialSkills,
  initialWebsiteUrl,
  initialCuratedRepos,
}: ProfileStudioProps) {
  const [open, setOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('edit') === '1';
    }
    return false;
  });

  const [role, setRole] = useState(initialRole);
  const [affiliation, setAffiliation] = useState<MemberAffiliationKey | null>(
    () => getMemberAffiliation(initialAffiliation)?.key ?? null
  );
  const [zone, setZone] = useState(initialZone || 'Karawang');
  const [bio, setBio] = useState(initialBio);
  const [skills, setSkills] = useState(initialSkills);
  const [websiteUrl, setWebsiteUrl] = useState(initialWebsiteUrl);

  const [selectedRepos, setSelectedRepos] = useState<FeaturedRepo[]>(initialCuratedRepos);
  const [availableRepos, setAvailableRepos] = useState<FeaturedRepo[]>(initialCuratedRepos);
  const [repoSearch, setRepoSearch] = useState('');
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [apiKeyLoading, setApiKeyLoading] = useState(false);
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const [apiKeyCopied, setApiKeyCopied] = useState(false);

  const maskApiKey = (raw: string): string => {
    const underscoreIdx = raw.indexOf('_');
    const prefix = underscoreIdx > 0 ? raw.slice(0, underscoreIdx + 1) : '';
    const suffix = raw.slice(-4);
    return `${prefix}••••••••••••${suffix}`;
  };

  const handleCopyApiKey = async () => {
    if (!apiKey) return;
    try {
      await navigator.clipboard?.writeText(apiKey);
      setApiKeyCopied(true);
      setTimeout(() => setApiKeyCopied(false), 1600);
    } catch {}
  };

  const renderApiKeySection = (wrapperClass: string) => (
    <div className={wrapperClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            <KeyRound className="h-3.5 w-3.5 text-emerald-500" />
            KarawangDev API Key
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            Satu key personal lintas layanan KarawangDev (Open Karawang API &amp; integrasi ekosistem berikutnya).
          </p>
        </div>
        <Button type="button" variant="outline" onClick={handleGenerateApiKey} disabled={apiKeyLoading}>
          {apiKeyLoading ? 'Memproses...' : apiKey ? 'Rotate Key' : 'Generate Key'}
        </Button>
      </div>
      {apiKey && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 font-mono text-xs text-emerald-700 dark:text-emerald-300">
          <span className="truncate">{apiKeyVisible ? apiKey : maskApiKey(apiKey)}</span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setApiKeyVisible((v) => !v)}
              aria-label={apiKeyVisible ? 'Sembunyikan API key' : 'Tampilkan API key'}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold hover:bg-emerald-500/20"
            >
              {apiKeyVisible ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
              {apiKeyVisible ? 'Tutup' : 'Lihat'}
            </button>
            <button
              type="button"
              onClick={handleCopyApiKey}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold hover:bg-emerald-500/20"
            >
              {apiKeyCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {apiKeyCopied ? 'Tersalin!' : 'Copy'}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  useEffect(() => {
    fetch('/api/api-key')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const data = d as { apiKey?: string } | null;
        if (data?.apiKey) setApiKey(data.apiKey);
      })
      .catch(() => {});
  }, []);

  async function handleGenerateApiKey() {
    setApiKeyLoading(true);
    try {
      const res = await fetch('/api/api-key', { method: 'POST' });
      if (res.ok) {
        const data = (await res.json()) as { apiKey?: string };
        if (data?.apiKey) {
          setApiKey(data.apiKey);
          setApiKeyVisible(true);
        }
      }
    } finally {
      setApiKeyLoading(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoadingRepos(true);

    fetchMemberGithubRepos(username)
      .then((ghRepos) => {
        if (!active) return;
        const merged = new Map<string, FeaturedRepo>();
        for (const r of initialCuratedRepos) {
          merged.set(r.repo_url, r);
        }
        for (const r of ghRepos) {
          if (!merged.has(r.repo_url)) {
            merged.set(r.repo_url, r);
          } else {
            const prev = merged.get(r.repo_url)!;
            merged.set(r.repo_url, { ...prev, stars: r.stars });
          }
        }
        setAvailableRepos(Array.from(merged.values()));
      })
      .catch(() => {
        if (active) {
          setStatusMsg({
            type: 'err',
            text: 'Gagal mengambil daftar repo terbaru dari GitHub, menampilkan daftar tersimpan.',
          });
        }
      })
      .finally(() => {
        if (active) setLoadingRepos(false);
      });

    return () => {
      active = false;
    };
  }, [open, username]);

  const isSelected = (repoUrl: string) => selectedRepos.some((r) => r.repo_url === repoUrl);

  const toggleRepo = (repo: FeaturedRepo) => {
    setSelectedRepos((prev) => {
      if (prev.some((r) => r.repo_url === repo.repo_url)) {
        return prev.filter((r) => r.repo_url !== repo.repo_url);
      }
      if (prev.length >= 12) return prev;
      return [...prev, repo];
    });
  };

  const promoteRepo = (repoUrl: string) => {
    setSelectedRepos((prev) => {
      const idx = prev.findIndex((r) => r.repo_url === repoUrl);
      if (idx <= 0) return prev;
      const item = prev[idx];
      return [item, ...prev.slice(0, idx), ...prev.slice(idx + 1)];
    });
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

  const handleSave = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);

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
          featured_repos: selectedRepos,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal menyimpan profil.');
      }

      setStatusMsg({ type: 'ok', text: 'Profil & kurasi project tersimpan. Memuat ulang...' });
      setTimeout(() => {
        window.location.href = `/u/${encodeURIComponent(username)}`;
      }, 650);
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan.',
      });
    } finally {
      setSaving(false);
    }
  };

  const filteredRepos = repoSearch.trim()
    ? availableRepos.filter(
        (r) =>
          r.name.toLowerCase().includes(repoSearch.toLowerCase()) ||
          r.description.toLowerCase().includes(repoSearch.toLowerCase()) ||
          r.tech_stack.toLowerCase().includes(repoSearch.toLowerCase())
      )
    : availableRepos;

  return (
    <div className="mt-6">
      {!open ? (
        <div className="space-y-4">
          {renderApiKeySection('rounded-xl border border-zinc-200 bg-white/80 p-4 dark:border-white/10 dark:bg-zinc-900/60')}
          <div className="flex justify-end">
            <Button type="button" onClick={() => setOpen(true)} className="gap-2 rounded-full">
              <PencilLine className="h-3.5 w-3.5" />
              Atur Profil &amp; Pilih Project
            </Button>
          </div>
        </div>
      ) : (
        <Card className="border-emerald-500/40 bg-white/95 p-6 shadow-lg dark:border-emerald-400/30 dark:bg-zinc-950/95">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-white/10">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
                OWNER STUDIO // EDIT MODE
              </p>
              <h2 className="mt-1 text-lg font-bold text-zinc-950 dark:text-zinc-50">
                Personalisasi Profil &amp; Kurasi Project
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup editor profil"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:border-white/10 dark:hover:bg-white/10 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSave} className="mt-5 space-y-6">
            <div>
              <span className="mb-2 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                Status Keterhubungan Karawang (opsional — klik lagi untuk mengosongkan)
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {MEMBER_AFFILIATIONS.map((item) => {
                  const active = affiliation === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleSelectAffiliation(item.key)}
                      aria-pressed={active}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                        active
                          ? 'border-emerald-500 bg-emerald-500/10 text-zinc-950 dark:border-emerald-400/70 dark:text-zinc-50'
                          : 'border-zinc-200 bg-zinc-50/70 text-zinc-700 hover:border-zinc-300 dark:border-white/10 dark:bg-white/[0.02] dark:text-zinc-300 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold">{item.label}</p>
                        <p className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                          {item.badgeCode}
                        </p>
                      </div>
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          active
                            ? 'border-emerald-500 bg-emerald-500 text-zinc-950'
                            : 'border-zinc-300 dark:border-zinc-700'
                        }`}
                      >
                        {active && <Check className="h-2.5 w-2.5 stroke-[2.5]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Role / Spesialisasi
                </label>
                <Input
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  maxLength={60}
                  placeholder="Misal: Fullstack Engineer, IoT Builder"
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
                  className="flex h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-100 dark:focus:border-emerald-400"
                >
                  {KARAWANG_ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Tech Stack / Skills (pisahkan dengan koma)
                </label>
                <Input
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  maxLength={140}
                  placeholder="TypeScript, Go, Astro, Cloudflare"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Website / Portfolio URL (opsional)
                </label>
                <Input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  maxLength={200}
                  placeholder="https://domainkamu.dev"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Bio Singkat
                </label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={220}
                  placeholder="Ceritakan apa yang sedang kamu bangun atau eksplor di Karawang..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-emerald-400"
                />
              </div>
            </div>

            {/* Curated Projects Picker */}
            <div className="border-t border-zinc-200 pt-5 dark:border-white/10">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
                    Pilih Project yang Ditampilkan ({selectedRepos.length}/12)
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                    Centang repo GitHub mana saja yang ingin kamu tampilkan di halaman profil publikmu.
                  </p>
                </div>
                <div className="relative w-full sm:w-60">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <Input
                    type="search"
                    value={repoSearch}
                    onChange={(e) => setRepoSearch(e.target.value)}
                    placeholder="Filter repository..."
                    className="pl-9 text-xs"
                  />
                </div>
              </div>

              {selectedRepos.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedRepos.map((repo, idx) => (
                    <span
                      key={repo.repo_url}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-700 dark:text-emerald-300"
                    >
                      <span>{repo.name}</span>
                      {idx > 0 && (
                        <button
                          type="button"
                          title="Jadikan paling atas"
                          onClick={() => promoteRepo(repo.repo_url)}
                          className="rounded p-0.5 hover:bg-emerald-500/20"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        title="Hapus dari daftar tampil"
                        onClick={() => toggleRepo(repo)}
                        className="rounded p-0.5 hover:bg-rose-500/20 hover:text-rose-500"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-4 grid max-h-[320px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 md:grid-cols-2">
                {loadingRepos ? (
                  <div className="col-span-full flex items-center justify-center gap-2 py-8 text-xs text-zinc-500">
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
                    Mengambil repository dari GitHub @{username}...
                  </div>
                ) : filteredRepos.length === 0 ? (
                  <div className="col-span-full py-8 text-center text-xs text-zinc-500">
                    Tidak ada repository yang cocok.
                  </div>
                ) : (
                  filteredRepos.map((repo) => {
                    const active = isSelected(repo.repo_url);
                    return (
                      <button
                        key={repo.repo_url}
                        type="button"
                        onClick={() => toggleRepo(repo)}
                        className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-left transition-all ${
                          active
                            ? 'border-emerald-500/60 bg-emerald-500/10'
                            : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-300 dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-white/20'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-mono text-xs font-bold text-zinc-950 dark:text-zinc-100">
                              {repo.name}
                            </span>
                            {typeof repo.stars === 'number' && repo.stars > 0 && (
                              <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-amber-600 dark:text-amber-400">
                                <Star className="h-2.5 w-2.5 fill-current" />
                                {repo.stars}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 line-clamp-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                            {repo.description || 'Tanpa deskripsi'}
                          </p>
                          {repo.tech_stack && (
                            <p className="mt-1.5 truncate font-mono text-[10px] text-zinc-500">
                              {repo.tech_stack}
                            </p>
                          )}
                        </div>
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            active
                              ? 'border-emerald-500 bg-emerald-500 text-zinc-950'
                              : 'border-zinc-300 dark:border-zinc-700'
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {renderApiKeySection('rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-white/10 dark:bg-zinc-900/50')}

            {statusMsg && (
              <div
                className={`rounded-xl border px-4 py-2.5 font-mono text-xs ${
                  statusMsg.type === 'ok'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                }`}
              >
                {statusMsg.text}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4 dark:border-white/10">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving} className="gap-2">
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Simpan Profil
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
