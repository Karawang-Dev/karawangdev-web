import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  ExternalLink,
  FolderGit2,
  Handshake,
  Inbox,
  Pencil,
  Plus,
  Shield,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminDashboardData,
  CommunityPartner,
  EventItem,
} from '../lib/db';

type TabKey = 'applications' | 'partners' | 'events' | 'projects' | 'members';

interface Props {
  initialData: AdminDashboardData;
  currentUserId: number;
  currentUsername: string;
}

const PARTNER_CATEGORIES = ['community', 'campus', 'coworking', 'company', 'media'] as const;

export default function AdminConsole({ initialData, currentUserId, currentUsername }: Props) {
  const [data, setData] = useState<AdminDashboardData>(initialData);
  const [tab, setTab] = useState<TabKey>('applications');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Partner form state
  const [editingPartnerId, setEditingPartnerId] = useState<number | null>(null);
  const [partnerName, setPartnerName] = useState('');
  const [partnerCategory, setPartnerCategory] = useState('community');
  const [partnerWebsite, setPartnerWebsite] = useState('');
  const [partnerLogo, setPartnerLogo] = useState('');
  const [partnerDesc, setPartnerDesc] = useState('');
  const [partnerActive, setPartnerActive] = useState(true);

  // Event form state
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [eventRegUrl, setEventRegUrl] = useState('');
  const [eventStatus, setEventStatus] = useState<'upcoming' | 'past'>('upcoming');
  const [eventIsDemo, setEventIsDemo] = useState(false);
  const [eventPartnerId, setEventPartnerId] = useState<string>('');
  const [eventDesc, setEventDesc] = useState('');

  // Project filter
  const [projectFilter, setProjectFilter] = useState<'all' | 'official' | 'member'>('all');

  const pendingCount = useMemo(
    () => data.applications.filter((a) => a.status === 'pending').length,
    [data.applications]
  );

  const filteredProjects = useMemo(() => {
    if (projectFilter === 'all') return data.projects;
    return data.projects.filter((p) => p.category === projectFilter);
  }, [data.projects, projectFilter]);

  async function callAdminApi(endpoint: string, payload: Record<string, unknown>, key: string, successText: string) {
    setBusyKey(key);
    setFeedback(null);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; data?: AdminDashboardData };
      if (!res.ok || !json.ok || !json.data) {
        setFeedback({ type: 'err', text: json.error || 'Terjadi kesalahan saat memproses aksi.' });
        return false;
      }
      setData(json.data);
      setFeedback({ type: 'ok', text: successText });
      return true;
    } catch {
      setFeedback({ type: 'err', text: 'Gagal menghubungi server admin.' });
      return false;
    } finally {
      setBusyKey(null);
    }
  }

  function resetPartnerForm() {
    setEditingPartnerId(null);
    setPartnerName('');
    setPartnerCategory('community');
    setPartnerWebsite('');
    setPartnerLogo('');
    setPartnerDesc('');
    setPartnerActive(true);
  }

  function startEditPartner(p: CommunityPartner) {
    setEditingPartnerId(p.id);
    setPartnerName(p.name);
    setPartnerCategory(p.category || 'community');
    setPartnerWebsite(p.website_url || '');
    setPartnerLogo(p.logo_url || '');
    setPartnerDesc(p.description || '');
    setPartnerActive(p.is_active === 1);
    setTab('partners');
  }

  async function handlePartnerSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    const ok = await callAdminApi(
      '/api/admin/partners',
      {
        action: 'save',
        id: editingPartnerId,
        name: partnerName,
        category: partnerCategory,
        website_url: partnerWebsite,
        logo_url: partnerLogo,
        description: partnerDesc,
        is_active: partnerActive,
      },
      'save-partner',
      editingPartnerId ? 'Data partner berhasil diperbarui.' : 'Partner baru berhasil ditambahkan.'
    );
    if (ok) resetPartnerForm();
  }

  function resetEventForm() {
    setEditingEventId(null);
    setEventTitle('');
    setEventDate('');
    setEventLocation('');
    setEventRegUrl('');
    setEventStatus('upcoming');
    setEventIsDemo(false);
    setEventPartnerId('');
    setEventDesc('');
  }

  function startEditEvent(ev: EventItem) {
    setEditingEventId(ev.id);
    setEventTitle(ev.title);
    setEventDate(ev.event_date);
    setEventLocation(ev.location);
    setEventRegUrl(ev.registration_url || '');
    setEventStatus(ev.status === 'past' ? 'past' : 'upcoming');
    setEventIsDemo(Number(ev.is_demo) === 1);
    setEventPartnerId(ev.partner_id ? String(ev.partner_id) : '');
    setEventDesc(ev.description);
    setTab('events');
  }

  async function handleEventSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    const ok = await callAdminApi(
      '/api/admin/events',
      {
        action: 'save',
        id: editingEventId,
        title: eventTitle,
        description: eventDesc,
        event_date: eventDate,
        location: eventLocation,
        registration_url: eventRegUrl,
        status: eventStatus,
        is_demo: eventIsDemo,
        partner_id: eventPartnerId || null,
      },
      'save-event',
      editingEventId ? 'Event berhasil diperbarui.' : 'Event baru berhasil dipublikasikan.'
    );
    if (ok) resetEventForm();
  }

  const tabs: { key: TabKey; label: string; count: number; badge?: number; icon: React.ReactNode }[] = [
    { key: 'applications', label: 'Pengajuan Partner', count: data.applications.length, badge: pendingCount, icon: <Inbox className="h-3.5 w-3.5" /> },
    { key: 'partners', label: 'Partners', count: data.partners.length, icon: <Handshake className="h-3.5 w-3.5" /> },
    { key: 'events', label: 'Events', count: data.events.length, icon: <CalendarPlus className="h-3.5 w-3.5" /> },
    { key: 'projects', label: 'Showcase Projects', count: data.projects.length, icon: <FolderGit2 className="h-3.5 w-3.5" /> },
    { key: 'members', label: 'Members', count: data.members.length, icon: <Users className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="mt-8 space-y-6">
      {/* Telemetry KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-2xl border border-zinc-200 bg-white/85 p-4 dark:border-white/10 dark:bg-zinc-950/75">
          <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">Pending Partner</p>
          <p className="mt-1 font-mono text-2xl font-black text-amber-600 dark:text-amber-400">{pendingCount}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white/85 p-4 dark:border-white/10 dark:bg-zinc-950/75">
          <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">Active Partners</p>
          <p className="mt-1 font-mono text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {data.partners.filter((p) => p.is_active === 1).length}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white/85 p-4 dark:border-white/10 dark:bg-zinc-950/75">
          <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">Events</p>
          <p className="mt-1 font-mono text-2xl font-black text-zinc-950 dark:text-zinc-50">{data.events.length}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white/85 p-4 dark:border-white/10 dark:bg-zinc-950/75">
          <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">Projects</p>
          <p className="mt-1 font-mono text-2xl font-black text-zinc-950 dark:text-zinc-50">{data.projects.length}</p>
        </div>
        <div className="col-span-2 rounded-2xl border border-zinc-200 bg-white/85 p-4 dark:border-white/10 dark:bg-zinc-950/75 sm:col-span-1">
          <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">Members</p>
          <p className="mt-1 font-mono text-2xl font-black text-zinc-950 dark:text-zinc-50">{data.members.length}</p>
        </div>
      </div>

      {/* Status Toast */}
      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 font-mono text-xs ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100"
            aria-label="Tutup pesan"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-4 dark:border-white/10">
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 font-mono text-xs font-semibold transition-all ${
                active
                  ? 'border-zinc-950 bg-zinc-950 text-zinc-50 dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-emerald-500/50 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-300'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              <span className="opacity-70">({item.count})</span>
              {item.badge && item.badge > 0 ? (
                <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-zinc-950">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Partner Applications */}
      {tab === 'applications' && (
        <section className="space-y-4">
          {data.applications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center font-mono text-xs text-zinc-500 dark:border-white/15">
              Belum ada pengajuan community partner masuk.
            </div>
          ) : (
            data.applications.map((app) => (
              <div
                key={app.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80 md:flex-row md:items-start"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                        app.status === 'pending'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : app.status === 'approved'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {app.status}
                    </span>
                    <span className="rounded-full border border-zinc-200 px-2.5 py-0.5 font-mono text-[10px] uppercase text-zinc-600 dark:border-white/10 dark:text-zinc-400">
                      {app.category}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">{app.created_at}</span>
                  </div>

                  <h3 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">{app.organization_name}</h3>
                  <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">{app.notes}</p>
                  <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-zinc-500">
                    <span>PIC: <strong className="text-zinc-800 dark:text-zinc-200">{app.contact_name}</strong></span>
                    <span>Kontak: <strong className="text-zinc-800 dark:text-zinc-200">{app.contact_handle}</strong></span>
                    {app.website_url && (
                      <a
                        href={app.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-600 hover:underline dark:text-emerald-400"
                      >
                        Website <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {app.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        callAdminApi(
                          '/api/admin/partner-applications',
                          { id: app.id, action: 'approve' },
                          `app-approve-${app.id}`,
                          `${app.organization_name} disetujui dan masuk ke daftar Community Partners.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 font-mono text-xs font-bold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                  )}
                  {app.status !== 'rejected' && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        callAdminApi(
                          '/api/admin/partner-applications',
                          { id: app.id, action: 'reject' },
                          `app-reject-${app.id}`,
                          `Pengajuan ${app.organization_name} ditandai rejected.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3 py-1.5 font-mono text-xs text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/10"
                    >
                      <X className="h-3.5 w-3.5" /> Tolak
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/partner-applications',
                        { id: app.id, action: 'delete' },
                        `app-del-${app.id}`,
                        'Log pengajuan dihapus.'
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-red-500/30 px-3 py-1.5 font-mono text-xs text-red-600 hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                    title="Hapus log pengajuan"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* TAB 2: Community Partners */}
      {tab === 'partners' && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handlePartnerSubmit}
            className="space-y-4 rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80 lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
                {editingPartnerId ? 'Edit Community Partner' : 'Tambah Community Partner'}
              </h2>
              {editingPartnerId && (
                <button
                  type="button"
                  onClick={resetPartnerForm}
                  className="font-mono text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Nama Komunitas / Instansi *</label>
                <input
                  required
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  placeholder="Contoh: KarawangJS"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">Kategori</label>
                  <select
                    value={partnerCategory}
                    onChange={(e) => setPartnerCategory(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  >
                    {PARTNER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    <input
                      type="checkbox"
                      checked={partnerActive}
                      onChange={(e) => setPartnerActive(e.target.checked)}
                      className="rounded border-zinc-300 accent-emerald-600"
                    />
                    Tampilkan (Active)
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Website URL</label>
                <input
                  type="url"
                  value={partnerWebsite}
                  onChange={(e) => setPartnerWebsite(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Logo URL (opsional)</label>
                <input
                  type="url"
                  value={partnerLogo}
                  onChange={(e) => setPartnerLogo(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Deskripsi Singkat</label>
                <textarea
                  rows={2}
                  value={partnerDesc}
                  onChange={(e) => setPartnerDesc(e.target.value)}
                  placeholder="Fokus komunitas / bentuk kolaborasi..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busyKey !== null}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-zinc-950 px-4 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-emerald-600 disabled:opacity-50 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
            >
              <Plus className="h-3.5 w-3.5" />
              {editingPartnerId ? 'Simpan Perubahan Partner' : 'Tambah Partner'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {data.partners.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${p.is_active === 1 ? 'bg-emerald-500' : 'bg-zinc-400'}`} />
                    <h3 className="truncate text-sm font-bold text-zinc-950 dark:text-zinc-50">{p.name}</h3>
                    <span className="rounded-full border border-zinc-200 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-500 dark:border-white/10">
                      {p.category}
                    </span>
                  </div>
                  {p.description && <p className="line-clamp-2 text-xs text-zinc-600 dark:text-zinc-400">{p.description}</p>}
                  {p.website_url && (
                    <a href={p.website_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-600 hover:underline dark:text-emerald-400">
                      {p.website_url} <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => startEditPartner(p)}
                    className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-3 py-1 font-mono text-[11px] hover:border-emerald-500/60 dark:border-white/15"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/partners',
                        { action: 'delete', id: p.id },
                        `del-partner-${p.id}`,
                        `Partner ${p.name} dihapus.`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-red-500/30 px-2.5 py-1 font-mono text-[11px] text-red-600 hover:bg-red-500/10 dark:text-red-400"
                    title="Hapus partner"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: Events */}
      {tab === 'events' && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleEventSubmit}
            className="space-y-4 rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80 lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
                {editingEventId ? 'Edit Event' : 'Buat Event Baru'}
              </h2>
              {editingEventId && (
                <button
                  type="button"
                  onClick={resetEventForm}
                  className="font-mono text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Judul Event *</label>
                <input
                  required
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="Contoh: KarawangDev Meetup #04"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">Tanggal & Jam *</label>
                  <input
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    placeholder="2026-12-20 19:00 WIB"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">Status</label>
                  <select
                    value={eventStatus}
                    onChange={(e) => setEventStatus(e.target.value === 'past' ? 'past' : 'upcoming')}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  >
                    <option value="upcoming">upcoming</option>
                    <option value="past">past</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Lokasi *</label>
                <input
                  required
                  value={eventLocation}
                  onChange={(e) => setEventLocation(e.target.value)}
                  placeholder="Galuh Mas / Online Google Meet"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Co-Host / Community Partner</label>
                <select
                  value={eventPartnerId}
                  onChange={(e) => setEventPartnerId(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                >
                  <option value="">Official KarawangDev (tanpa partner)</option>
                  {data.partners.map((p) => (
                    <option key={p.id} value={String(p.id)}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Link Pendaftaran (opsional)</label>
                <input
                  type="url"
                  value={eventRegUrl}
                  onChange={(e) => setEventRegUrl(e.target.value)}
                  placeholder="https://lu.ma/..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Deskripsi Agenda *</label>
                <textarea
                  required
                  rows={3}
                  value={eventDesc}
                  onChange={(e) => setEventDesc(e.target.value)}
                  placeholder="Ringkasan topik, pembicara, atau format sesi..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <label className="inline-flex items-center gap-2 font-mono text-xs text-amber-700 dark:text-amber-300">
                <input
                  type="checkbox"
                  checked={eventIsDemo}
                  onChange={(e) => setEventIsDemo(e.target.checked)}
                  className="rounded border-zinc-300 accent-amber-500"
                />
                Tandai sebagai Contoh / Demo (belum resmi)
              </label>
            </div>

            <button
              type="submit"
              disabled={busyKey !== null}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-zinc-950 px-4 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-emerald-600 disabled:opacity-50 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              {editingEventId ? 'Simpan Perubahan Event' : 'Publikasikan Event'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {data.events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80 sm:flex-row sm:items-start"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        ev.status === 'upcoming'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {ev.status}
                    </span>
                    {Number(ev.is_demo) === 1 && (
                      <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">
                        DEMO / CONTOH
                      </span>
                    )}
                    {ev.partner_name && (
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-700 dark:text-emerald-300">
                        Partner: {ev.partner_name}
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-zinc-500">{ev.event_date}</span>
                  </div>
                  <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">{ev.title}</h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">{ev.location}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => startEditEvent(ev)}
                    className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-3 py-1 font-mono text-[11px] hover:border-emerald-500/60 dark:border-white/15"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/events',
                        { action: 'delete', id: ev.id },
                        `del-event-${ev.id}`,
                        `Event "${ev.title}" dihapus.`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-red-500/30 px-2.5 py-1 font-mono text-[11px] text-red-600 hover:bg-red-500/10 dark:text-red-400"
                    title="Hapus event"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: Showcase Projects */}
      {tab === 'projects' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'official', 'member'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setProjectFilter(f)}
                className={`rounded-full border px-3 py-1 font-mono text-[11px] uppercase ${
                  projectFilter === f
                    ? 'border-emerald-500 bg-emerald-500/15 font-semibold text-emerald-700 dark:text-emerald-300'
                    : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-400'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredProjects.map((proj) => (
              <div
                key={proj.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        proj.is_active === 1
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-zinc-200 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {proj.is_active === 1 ? 'visible' : 'hidden'}
                    </span>
                    <span className="rounded-full border border-zinc-200 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-500 dark:border-white/10">
                      {proj.category}
                    </span>
                    {proj.author_username && (
                      <span className="font-mono text-[11px] text-zinc-500">@{proj.author_username}</span>
                    )}
                  </div>
                  <h3 className="truncate text-sm font-bold text-zinc-950 dark:text-zinc-50">{proj.name}</h3>
                  <a
                    href={proj.repo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    {proj.repo_url} <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/projects',
                        { action: 'update', id: proj.id, is_active: proj.is_active === 1 ? 0 : 1 },
                        `proj-vis-${proj.id}`,
                        `Project ${proj.name} ${proj.is_active === 1 ? 'disembunyikan' : 'ditampilkan'}.`
                      )
                    }
                    className="rounded-full border border-zinc-300 px-3 py-1 font-mono text-[11px] hover:bg-zinc-100 dark:border-white/15 dark:hover:bg-white/10"
                  >
                    {proj.is_active === 1 ? 'Sembunyikan' : 'Tampilkan'}
                  </button>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/projects',
                        {
                          action: 'update',
                          id: proj.id,
                          category: proj.category === 'official' ? 'member' : 'official',
                        },
                        `proj-cat-${proj.id}`,
                        `Kategori ${proj.name} dipindahkan ke ${proj.category === 'official' ? 'member' : 'official'}.`
                      )
                    }
                    className="rounded-full border border-zinc-300 px-3 py-1 font-mono text-[11px] hover:bg-zinc-100 dark:border-white/15 dark:hover:bg-white/10"
                  >
                    Jadikan {proj.category === 'official' ? 'Member' : 'Official'}
                  </button>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/projects',
                        { action: 'delete', id: proj.id },
                        `proj-del-${proj.id}`,
                        `Project ${proj.name} dihapus permanen.`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-red-500/30 px-2.5 py-1 font-mono text-[11px] text-red-600 hover:bg-red-500/10 dark:text-red-400"
                    title="Hapus project"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 5: Members & Admin Access */}
      {tab === 'members' && (
        <section className="space-y-3">
          {data.members.map((m) => {
            const isSelf = m.id === currentUserId;
            const serial = `KRW-DEV-#${String(m.id).padStart(3, '0')}`;
            return (
              <div
                key={m.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3.5">
                  <img
                    src={m.avatar_url || `https://github.com/${m.username}.png`}
                    alt={m.username}
                    className="h-10 w-10 rounded-full border border-zinc-200 object-cover dark:border-white/10"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`/u/${m.username}`}
                        className="text-sm font-bold text-zinc-950 hover:text-emerald-600 dark:text-zinc-50 dark:hover:text-emerald-400"
                      >
                        {m.name || m.username}
                      </a>
                      <span className="font-mono text-[11px] text-zinc-500">@{m.username}</span>
                      <span className="font-mono text-[10px] text-amber-600 dark:text-amber-300">{serial}</span>
                      {m.is_admin === 1 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                          <ShieldCheck className="h-3 w-3" /> Admin
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                      {m.role || 'Developer'} · {m.zone || 'Karawang'} · {m.project_count} repo showcase
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={busyKey !== null || isSelf}
                    title={isSelf ? `Login aktif sebagai @${currentUsername}` : 'Ubah status admin member'}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/members',
                        { id: m.id, is_admin: m.is_admin !== 1 },
                        `member-admin-${m.id}`,
                        m.is_admin === 1
                          ? `Akses admin @${m.username} dicabut.`
                          : `@${m.username} sekarang memiliki akses admin.`
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-colors disabled:opacity-45 ${
                      m.is_admin === 1
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300'
                        : 'border-zinc-300 text-zinc-700 hover:border-emerald-500/60 hover:text-emerald-700 dark:border-white/15 dark:text-zinc-300'
                    }`}
                  >
                    <Shield className="h-3.5 w-3.5" />
                    {isSelf
                      ? 'Akun Kamu'
                      : m.is_admin === 1
                      ? 'Cabut Admin'
                      : 'Jadikan Admin'}
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
