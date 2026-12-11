import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  ExternalLink,
  MapPin,
  Plus,
  Search,
  Send,
  X,
} from 'lucide-react';
import type { CommunityJobItem, JobType, WorkMode } from '../lib/db';

interface Props {
  initialJobs: CommunityJobItem[];
  viewer: { id: number; username: string } | null;
  isAdmin?: boolean;
}

const JOB_TYPE_LABELS: Record<JobType, string> = {
  fulltime: 'Full-Time',
  parttime: 'Part-Time',
  freelance: 'Freelance / Project',
  internship: 'Internship / Magang',
};

const WORK_MODE_LABELS: Record<WorkMode, string> = {
  onsite: 'On-Site',
  hybrid: 'Hybrid',
  remote: 'Remote',
};

export default function JobsBoard({ initialJobs, viewer, isAdmin = false }: Props) {
  const [jobs, setJobs] = useState<CommunityJobItem[]>(initialJobs);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<JobType | 'all'>('all');
  const [modeFilter, setModeFilter] = useState<WorkMode | 'all'>('all');
  const [showForm, setShowForm] = useState(false);

  // Submit form state
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobType, setJobType] = useState<JobType>('fulltime');
  const [workMode, setWorkMode] = useState<WorkMode>('onsite');
  const [location, setLocation] = useState('Karawang');
  const [salaryRange, setSalaryRange] = useState('');
  const [techStack, setTechStack] = useState('');
  const [description, setDescription] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (typeFilter !== 'all' && job.job_type !== typeFilter) return false;
      if (modeFilter !== 'all' && job.work_mode !== modeFilter) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.company_name.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        (job.tech_stack || '').toLowerCase().includes(q)
      );
    });
  }, [jobs, search, typeFilter, modeFilter]);

  async function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    if (!viewer) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          title,
          company_name: companyName,
          job_type: jobType,
          work_mode: workMode,
          location,
          salary_range: salaryRange,
          tech_stack: techStack,
          description,
          apply_url: applyUrl,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        pending?: boolean;
        error?: string;
        jobs?: CommunityJobItem[];
      };
      if (!res.ok || !json.ok) {
        setFeedback({ type: 'err', text: json.error || 'Gagal mengirim lowongan.' });
        return;
      }
      if (Array.isArray(json.jobs)) setJobs(json.jobs);
      setTitle('');
      setCompanyName('');
      setLocation('Karawang');
      setSalaryRange('');
      setTechStack('');
      setDescription('');
      setApplyUrl('');
      setShowForm(false);
      setFeedback({
        type: 'ok',
        text: json.pending
          ? 'Lowongan terkirim ke antrean review admin (/admin). Akan langsung tayang dan diumumkan ke Discord setelah disetujui!'
          : 'Lowongan berhasil dipublikasikan ke Jobs Board & diumumkan ke Discord!',
      });
    } catch {
      setFeedback({ type: 'err', text: 'Gagal menghubungi server.' });
    } finally {
      setBusy(false);
    }
  }

  async function handleCloseJob(jobId: number) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'close', id: jobId }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; jobs?: CommunityJobItem[] };
      if (!res.ok || !json.ok) {
        setFeedback({ type: 'err', text: json.error || 'Gagal menutup lowongan.' });
        return;
      }
      if (Array.isArray(json.jobs)) setJobs(json.jobs);
      setFeedback({ type: 'ok', text: 'Lowongan ditandai selesai / ditutup.' });
    } catch {
      setFeedback({ type: 'err', text: 'Gagal menghubungi server.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Action & Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as JobType | 'all')}
            aria-label="Filter tipe pekerjaan"
            className="h-9 rounded-lg border border-zinc-300 bg-white px-2.5 font-mono text-xs text-zinc-800 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <option value="all">Semua Tipe</option>
            {(Object.keys(JOB_TYPE_LABELS) as JobType[]).map((t) => (
              <option key={t} value={t}>
                {JOB_TYPE_LABELS[t]}
              </option>
            ))}
          </select>

          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as WorkMode | 'all')}
            aria-label="Filter mode kerja"
            className="h-9 rounded-lg border border-zinc-300 bg-white px-2.5 font-mono text-xs text-zinc-800 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <option value="all">Semua Mode</option>
            {(Object.keys(WORK_MODE_LABELS) as WorkMode[]).map((m) => (
              <option key={m} value={m}>
                {WORK_MODE_LABELS[m]}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari posisi, stack, kota..."
              className="h-9 rounded-lg border border-zinc-300 bg-white pl-8 pr-3 font-mono text-xs text-zinc-800 outline-none focus:border-emerald-500 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-200"
            />
          </div>
        </div>

        {viewer ? (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-zinc-950 px-4 py-2 font-mono text-xs font-bold uppercase text-white transition-colors hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
          >
            {showForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showForm ? 'Tutup Form' : 'Posting Loker / Proyek'}
          </button>
        ) : (
          <a
            href="/api/auth/login"
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-zinc-950 px-4 py-2 font-mono text-xs font-bold uppercase text-white hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950"
          >
            Login untuk Posting →
          </a>
        )}
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 font-mono text-xs ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Tutup pesan">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Submit Job Form */}
      {showForm && viewer && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border border-emerald-500/35 bg-white/95 p-6 shadow-sm dark:bg-zinc-950/90"
        >
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              SUBMIT OPPORTUNITY · AUTO EXPIRE 30 HARI
            </p>
            <h2 className="mt-1 text-lg font-bold text-zinc-950 dark:text-zinc-50">
              Pasang Info Lowongan IT atau Proyek Freelance
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-mono text-[11px] text-zinc-500">Posisi / Judul Proyek *</label>
              <input
                required
                minLength={4}
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Backend Engineer (Go / Node.js)"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[11px] text-zinc-500">Perusahaan / Klien *</label>
              <input
                required
                minLength={2}
                maxLength={100}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Contoh: PT Tech Karawang / UMKM Lokal"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[11px] text-zinc-500">Tipe</label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value as JobType)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
              >
                {(Object.keys(JOB_TYPE_LABELS) as JobType[]).map((t) => (
                  <option key={t} value={t}>
                    {JOB_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[11px] text-zinc-500">Mode Kerja</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
              >
                {(Object.keys(WORK_MODE_LABELS) as WorkMode[]).map((m) => (
                  <option key={m} value={m}>
                    {WORK_MODE_LABELS[m]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[11px] text-zinc-500">Lokasi *</label>
              <input
                required
                maxLength={80}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Karawang / KIIC / Cikarang / Remote"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[11px] text-zinc-500">Kisaran Gaji / Budget (opsional)</label>
              <input
                maxLength={80}
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
                placeholder="Contoh: Rp 7–11 jt / bulan atau Negotiable"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-mono text-[11px] text-zinc-500">Tech Stack (pisahkan koma)</label>
              <input
                maxLength={140}
                value={techStack}
                onChange={(e) => setTechStack(e.target.value)}
                placeholder="TypeScript, Next.js, PostgreSQL"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[11px] text-zinc-500">Link Lamar / Kontak (https://...) *</label>
              <input
                required
                type="url"
                maxLength={260}
                value={applyUrl}
                onChange={(e) => setApplyUrl(e.target.value)}
                placeholder="https://... (link form, LinkedIn, atau WhatsApp wa.me/...)"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-mono text-[11px] text-zinc-500">Deskripsi Singkat &amp; Kualifikasi *</label>
            <textarea
              required
              minLength={15}
              maxLength={600}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan tanggung jawab, stack utama, dan cara melamar..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-5 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-emerald-600 disabled:opacity-50 dark:bg-emerald-400 dark:text-zinc-950"
            >
              <Send className="h-3.5 w-3.5" />
              {busy ? 'Mengirim...' : isAdmin ? 'Publish Lowongan' : 'Kirim untuk Review'}
            </button>
          </div>
        </form>
      )}

      {/* Job Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-300 p-12 text-center dark:border-white/15">
          <Briefcase className="mx-auto h-7 w-7 text-zinc-400" />
          <p className="mt-3 font-mono text-xs text-zinc-500">
            BELUM ADA LOWONGAN / PROYEK AKTIF YANG COCOK.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Punya info loker IT di Karawang/Cikarang atau proyek freelance? Bantu bagikan di atas!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((job) => {
            const tags = (job.tech_stack || '')
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
              .slice(0, 5);
            const canClose = Boolean(
              viewer && (isAdmin || job.posted_by_member_id === viewer.id)
            );
            return (
              <article
                key={job.id}
                className="flex flex-col justify-between rounded-3xl border border-zinc-200 bg-white/95 p-6 shadow-sm transition-colors hover:border-emerald-500/50 dark:border-white/10 dark:bg-zinc-950/90 dark:shadow-none"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                    <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-bold uppercase text-emerald-700 dark:text-emerald-300">
                      {JOB_TYPE_LABELS[job.job_type] ?? job.job_type}
                    </span>
                    <span className="rounded-full border border-zinc-200 px-2.5 py-0.5 font-semibold uppercase text-zinc-600 dark:border-white/10 dark:text-zinc-300">
                      {WORK_MODE_LABELS[job.work_mode] ?? job.work_mode}
                    </span>
                    {job.salary_range && (
                      <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 font-bold text-amber-700 dark:text-amber-300">
                        {job.salary_range}
                      </span>
                    )}
                  </div>

                  <h2 className="mt-3 text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                    {job.title}
                  </h2>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1 font-semibold text-zinc-800 dark:text-zinc-200">
                      <Building2 className="h-3.5 w-3.5 text-emerald-500" />
                      {job.company_name}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                      {job.location}
                    </span>
                  </div>

                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {job.description}
                  </p>

                  {tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-[10px] text-zinc-700 dark:bg-white/5 dark:text-zinc-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/80 pt-4 dark:border-white/10">
                  <span className="font-mono text-[10.5px] text-zinc-500">
                    {job.posted_by_username ? `Oleh @${job.posted_by_username}` : 'Community Board'}
                  </span>
                  <div className="flex items-center gap-2">
                    {canClose && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleCloseJob(job.id)}
                        className="rounded-full border border-zinc-300 px-3 py-1.5 font-mono text-[10.5px] font-semibold text-zinc-600 hover:border-rose-500/50 hover:text-rose-600 dark:border-white/15 dark:text-zinc-400"
                      >
                        Tutup
                      </button>
                    )}
                    <a
                      href={job.apply_url}
                      target="_blank"
                      rel="noopener noreferrer ugc"
                      className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-4 py-1.5 font-mono text-[11px] font-bold uppercase text-white transition-colors hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
                    >
                      <span>Lamar / Kontak</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
