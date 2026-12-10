import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ExternalLink,
  Globe,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { ProjectPageRecord, RankedProjectItem } from '../lib/db';
import {
  normalizeProjectPageAccent,
  normalizeProjectPagePreset,
  parseHighlightsJson,
  PROJECT_PAGE_ACCENTS,
  PROJECT_PAGE_PRESETS,
  suggestProjectPageSlug,
  type ProjectPageAccent,
  type ProjectPageHighlight,
  type ProjectPagePreset,
} from '../lib/projectPage';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';

interface ProjectLandingStudioProps {
  origin: string;
  projects: RankedProjectItem[];
  initialPages: ProjectPageRecord[];
  initialProjectId?: number | null;
  embedded?: boolean;
  onPageChange?: (projectId: number, page: ProjectPageRecord | null) => void;
}

export default function ProjectLandingStudio({
  origin,
  projects,
  initialPages,
  initialProjectId = null,
  embedded = false,
  onPageChange,
}: ProjectLandingStudioProps) {
  const [pagesByProject, setPagesByProject] = useState<Map<number, ProjectPageRecord>>(
    () => new Map(initialPages.map((p) => [p.project_id, p]))
  );
  const [activeProjectId, setActiveProjectId] = useState<number | null>(initialProjectId);

  const [slug, setSlug] = useState('');
  const [preset, setPreset] = useState<ProjectPagePreset>('cli');
  const [accent, setAccent] = useState<ProjectPageAccent>('emerald');
  const [tagline, setTagline] = useState('');
  const [installCmd, setInstallCmd] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [heroImageUrl, setHeroImageUrl] = useState('');
  const [terminalPreview, setTerminalPreview] = useState('');
  const [highlights, setHighlights] = useState<ProjectPageHighlight[]>([]);
  const [showReadme, setShowReadme] = useState(true);
  const [readmeMarkdown, setReadmeMarkdown] = useState('');
  const [latestVersion, setLatestVersion] = useState('');
  const [releaseUrl, setReleaseUrl] = useState('');

  const [syncingGithub, setSyncingGithub] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;
  const existingPage = activeProject ? pagesByProject.get(activeProject.id) ?? null : null;

  const hydrateEditorForProject = (project: RankedProjectItem, page: ProjectPageRecord | null) => {
    setFeedback(null);
    if (page) {
      setSlug(page.slug);
      setPreset(normalizeProjectPagePreset(page.preset));
      setAccent(normalizeProjectPageAccent(page.accent));
      setTagline(page.tagline || project.description || '');
      setInstallCmd(page.install_cmd || '');
      setCtaLabel(page.cta_label || '');
      setCtaUrl(page.cta_url || project.live_url || '');
      setHeroImageUrl(page.hero_image_url || '');
      setTerminalPreview(page.terminal_preview || '');
      setHighlights(parseHighlightsJson(page.highlights_json));
      setShowReadme(page.show_readme === 1);
      setReadmeMarkdown(page.readme_markdown || '');
      setLatestVersion(page.latest_version || '');
      setReleaseUrl(page.release_url || '');
      return;
    }

    const defaultPreset: ProjectPagePreset =
      project.topic === 'cli' || project.topic === 'iot'
        ? 'cli'
        : project.topic === 'apps' || project.topic === 'game'
          ? 'app'
          : 'docs';

    setSlug(suggestProjectPageSlug(project.name));
    setPreset(defaultPreset);
    setAccent('emerald');
    setTagline(project.description || '');
    setInstallCmd('');
    setCtaLabel(project.live_url ? 'Buka Live Demo' : '');
    setCtaUrl(project.live_url || '');
    setHeroImageUrl('');
    setTerminalPreview(`$ git clone ${project.repo_url}\n$ cd ${project.name}`);
    setHighlights([]);
    setShowReadme(true);
    setReadmeMarkdown('');
    setLatestVersion('');
    setReleaseUrl('');
  };

  useEffect(() => {
    if (!initialProjectId) return;
    const proj = projects.find((p) => p.id === initialProjectId);
    if (!proj) return;
    setActiveProjectId(proj.id);
    hydrateEditorForProject(proj, pagesByProject.get(proj.id) ?? null);
  }, [initialProjectId]);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<{ projectId?: number }>).detail;
      const proj = projects.find((p) => p.id === detail?.projectId) ?? projects[0];
      if (!proj) return;
      setActiveProjectId(proj.id);
      hydrateEditorForProject(proj, pagesByProject.get(proj.id) ?? null);
    };

    window.addEventListener('kd-landing:open', onOpen);
    return () => window.removeEventListener('kd-landing:open', onOpen);
  }, [projects, pagesByProject]);

  const handleSyncGithub = async () => {
    if (!activeProject || syncingGithub) return;
    setSyncingGithub(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/project-pages/sync-github?projectId=${activeProject.id}`);
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        seed?: {
          tagline: string;
          ctaLabel: string;
          ctaUrl: string;
          installCmd: string;
          terminalPreview: string;
          latestVersion: string;
          releaseUrl: string;
          highlights: ProjectPageHighlight[];
          readmeMarkdown: string;
        };
      };
      if (!res.ok || !json.ok || !json.seed) {
        throw new Error(json.error || 'Gagal menyinkronkan data dari GitHub.');
      }
      const s = json.seed;
      if (s.tagline) setTagline(s.tagline);
      if (s.installCmd) setInstallCmd(s.installCmd);
      if (s.ctaLabel && !ctaLabel) setCtaLabel(s.ctaLabel);
      if (s.ctaUrl && !ctaUrl) setCtaUrl(s.ctaUrl);
      if (s.terminalPreview) setTerminalPreview(s.terminalPreview);
      if (s.latestVersion) setLatestVersion(s.latestVersion);
      if (s.releaseUrl) setReleaseUrl(s.releaseUrl);
      if (s.highlights.length > 0 && highlights.length === 0) setHighlights(s.highlights);
      if (s.readmeMarkdown) setReadmeMarkdown(s.readmeMarkdown);
      setFeedback({
        type: 'ok',
        text: 'README, versi rilis, & saran install berhasil ditarik dari GitHub! Tinggal klik Klaim/Simpan.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menarik data GitHub.',
      });
    } finally {
      setSyncingGithub(false);
    }
  };

  const handleSave = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeProject || saving) return;
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/project-pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: activeProject.id,
          slug,
          preset,
          accent,
          tagline,
          installCmd,
          ctaLabel,
          ctaUrl,
          heroImageUrl,
          terminalPreview,
          highlights,
          showReadme,
          readmeMarkdown,
          latestVersion,
          releaseUrl,
          isPublished: 1,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        page?: ProjectPageRecord;
      };
      if (!res.ok || !json.ok || !json.page) {
        throw new Error(json.error || 'Gagal menyimpan landing page.');
      }
      setPagesByProject((prev) => {
        const next = new Map(prev);
        next.set(activeProject.id, json.page!);
        return next;
      });
      onPageChange?.(activeProject.id, json.page);
      setSlug(json.page.slug);
      setFeedback({
        type: 'ok',
        text: `Aktif! Landing page bisa dibuka di /p/${json.page.slug}`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeProject || !existingPage || deleting) return;
    setDeleting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/project-pages', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: activeProject.id }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Gagal menghapus landing page.');
      }
      setPagesByProject((prev) => {
        const next = new Map(prev);
        next.delete(activeProject.id);
        return next;
      });
      onPageChange?.(activeProject.id, null);
      setFeedback({ type: 'ok', text: `Landing page /p/${existingPage.slug} dihapus.` });
      if (!embedded) setActiveProjectId(null);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menghapus.',
      });
    } finally {
      setDeleting(false);
    }
  };

  if (!activeProject) return null;

  const cleanSlugPreview = slug.trim().toLowerCase() || suggestProjectPageSlug(activeProject.name);
  const liveLandingUrl = `${origin}/p/${encodeURIComponent(cleanSlugPreview)}`;

  return (
    <Card
      id="project-landing-studio"
      className={
        embedded
          ? 'border-zinc-200 p-6 shadow-sm dark:border-white/10'
          : 'mt-8 scroll-mt-24 border-emerald-500/40 p-6 shadow-lg dark:border-emerald-400/35'
      }
    >
      <form onSubmit={handleSave} className="space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-zinc-200 pb-4 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
                LANDING PAGE KARAWANGDEV
              </span>
              {existingPage ? (
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  Aktif
                </span>
              ) : (
                <span className="rounded-full bg-zinc-200 px-2 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-white/10 dark:text-zinc-400">
                  Belum diklaim
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              Alamat halaman: <code className="font-mono text-emerald-600 dark:text-emerald-400">{liveLandingUrl}</code>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSyncGithub()}
              disabled={syncingGithub}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3.5 py-1.5 font-mono text-[11px] font-bold text-amber-700 hover:bg-amber-500/20 disabled:opacity-50 dark:text-amber-300"
            >
              {syncingGithub ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Tarik Info dari GitHub
            </button>

            {existingPage && (
              <a
                href={`/p/${encodeURIComponent(existingPage.slug)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-1.5 font-mono text-[11px] font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                Buka /p/{existingPage.slug} <ExternalLink className="h-3 w-3" />
              </a>
            )}

            {!embedded && (
              <button
                type="button"
                onClick={() => setActiveProjectId(null)}
                aria-label="Tutup studio landing page"
                className="rounded-full border border-zinc-300 p-1.5 text-zinc-600 hover:text-zinc-950 dark:border-white/15 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Step 1 & 2: Slug + Accent + Preset */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              <Globe className="h-3 w-3 text-emerald-500" />
              1. URL Slug
            </label>
            <div className="flex items-center gap-2">
              <span className="rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 font-mono text-xs text-zinc-500 dark:border-white/10 dark:bg-zinc-900">
                /p/
              </span>
              <Input
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                maxLength={48}
                placeholder="run-cli"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              2. Warna Aksen
            </label>
            <div className="flex flex-wrap gap-2 pt-1">
              {PROJECT_PAGE_ACCENTS.map((item) => {
                const active = accent === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAccent(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold transition-all ${
                      active
                        ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                        : 'border-zinc-200 text-zinc-700 hover:border-zinc-400 dark:border-white/10 dark:text-zinc-300'
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${item.swatchClass}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="mb-2 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              3. Gaya Tampilan
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {PROJECT_PAGE_PRESETS.map((item) => {
                const active = preset === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPreset(item.id)}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                        : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-400 dark:border-white/10 dark:bg-zinc-900/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        {item.label}
                      </span>
                      {active && <Check className="h-3.5 w-3.5 text-emerald-500" />}
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">{item.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Core Copy */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              4. Tagline Singkat
            </label>
            <Input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              maxLength={180}
              placeholder="CLI produktivitas macOS dengan dual-mode interaction..."
            />
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Install Command (opsional)
            </label>
            <Input
              value={installCmd}
              onChange={(e) => setInstallCmd(e.target.value)}
              maxLength={160}
              placeholder="brew install naenmad/tap/run-cli"
            />
          </div>
        </div>

        {/* Progressive Disclosure: Advanced Fields */}
        <details className="group rounded-2xl border border-zinc-200 bg-zinc-50/60 p-4 dark:border-white/10 dark:bg-zinc-900/40">
          <summary className="flex cursor-pointer list-none items-center justify-between font-mono text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            <span>Detail Lanjutan (Tombol CTA, Terminal/Screenshot, Fitur &amp; README)</span>
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
          </summary>

          <div className="mt-4 space-y-4 border-t border-zinc-200 pt-4 dark:border-white/10">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Versi Rilis
                </label>
                <Input
                  value={latestVersion}
                  onChange={(e) => setLatestVersion(e.target.value)}
                  maxLength={32}
                  placeholder="v0.4.2"
                />
              </div>
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Label Tombol CTA
                </label>
                <Input
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  maxLength={48}
                  placeholder="Download Release"
                />
              </div>
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  URL Tombol CTA
                </label>
                <Input
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  maxLength={200}
                  placeholder="https://github.com/.../releases"
                />
              </div>
            </div>

            {preset === 'app' && (
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Screenshot / Hero Image URL
                </label>
                <Input
                  value={heroImageUrl}
                  onChange={(e) => setHeroImageUrl(e.target.value)}
                  maxLength={200}
                  placeholder="https://raw.githubusercontent.com/.../preview.png"
                />
              </div>
            )}

            {preset === 'cli' && (
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Terminal Preview Snippet
                </label>
                <textarea
                  rows={3}
                  value={terminalPreview}
                  onChange={(e) => setTerminalPreview(e.target.value)}
                  maxLength={1200}
                  placeholder="$ run-cli --help"
                  className="w-full rounded-lg border border-zinc-300 bg-zinc-950 px-3 py-2 font-mono text-xs text-emerald-300 focus:border-emerald-500 focus:outline-none dark:border-zinc-800"
                />
              </div>
            )}

            {/* Highlights */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Highlight Fitur (maks. 4)
                </label>
                {highlights.length < 4 && (
                  <button
                    type="button"
                    onClick={() => setHighlights((prev) => [...prev, { title: '', description: '' }])}
                    className="inline-flex items-center gap-1 rounded-full border border-zinc-300 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 hover:border-emerald-500/50 dark:border-white/15 dark:text-zinc-300"
                  >
                    <Plus className="h-3 w-3" /> Tambah
                  </button>
                )}
              </div>
              {highlights.length > 0 && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {highlights.map((item, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-xl border border-zinc-200 bg-white p-3 dark:border-white/10 dark:bg-zinc-950"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Input
                          value={item.title}
                          onChange={(e) =>
                            setHighlights((prev) =>
                              prev.map((h, i) => (i === idx ? { ...h, title: e.target.value } : h))
                            )
                          }
                          maxLength={80}
                          placeholder={`Judul fitur #${idx + 1}`}
                        />
                        <button
                          type="button"
                          onClick={() => setHighlights((prev) => prev.filter((_, i) => i !== idx))}
                          className="rounded p-1 text-zinc-400 hover:text-rose-500"
                          aria-label="Hapus fitur"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <Input
                        value={item.description}
                        onChange={(e) =>
                          setHighlights((prev) =>
                            prev.map((h, i) => (i === idx ? { ...h, description: e.target.value } : h))
                          )
                        }
                        maxLength={220}
                        placeholder="Penjelasan singkat fitur..."
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* README Markdown */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Dokumentasi / README Markdown
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                  <input
                    type="checkbox"
                    checked={showReadme}
                    onChange={(e) => setShowReadme(e.target.checked)}
                    className="rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Tampilkan README di `/p/{cleanSlugPreview}`</span>
                </label>
              </div>
              {showReadme && (
                <textarea
                  rows={6}
                  value={readmeMarkdown}
                  onChange={(e) => setReadmeMarkdown(e.target.value)}
                  maxLength={24000}
                  placeholder="Klik 'Tarik Info dari GitHub' di atas untuk otomatis mengisi README.md..."
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
              )}
            </div>
          </div>
        </details>

        {feedback && (
          <div
            className={`rounded-xl border px-4 py-2.5 font-mono text-xs ${
              feedback.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 dark:border-white/10">
          {existingPage ? (
            <button
              type="button"
              onClick={() => void handleDelete()}
              disabled={deleting}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 px-3.5 py-2 font-mono text-[11px] font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
            >
              {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              Hapus /p/{existingPage.slug}
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            {!embedded && (
              <Button type="button" variant="outline" onClick={() => setActiveProjectId(null)}>
                Tutup
              </Button>
            )}
            <Button type="submit" disabled={saving} className="gap-2 rounded-full px-6">
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              {existingPage ? 'Simpan Landing Page' : 'Klaim & Publikasikan'}
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}
