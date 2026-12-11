import React, { useMemo, useState } from 'react';
import { Coffee, HelpCircle, Lightbulb, MapPin, Rocket, Send, Trash2 } from 'lucide-react';
import type { DevlogItem, DevlogMood } from '../lib/db';

interface MemberProjectOption {
  id: number;
  name: string;
}

interface Props {
  initialItems: DevlogItem[];
  viewer: { id: number; username: string } | null;
  viewerProjects: MemberProjectOption[];
  isAdmin?: boolean;
}

const MOOD_META: Record<
  DevlogMood,
  { label: string; short: string; badgeClass: string; icon: React.ReactNode }
> = {
  shipping: {
    label: 'Lagi Shipping',
    short: 'SHIPPING',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    icon: <Rocket className="h-3 w-3" />,
  },
  wfc: {
    label: 'WFC / Kopdar',
    short: 'WFC / KOPDAR',
    badgeClass: 'border-amber-500/45 bg-amber-500/15 text-amber-800 dark:text-amber-300',
    icon: <Coffee className="h-3 w-3" />,
  },
  til: {
    label: 'TIL (Baru Tau)',
    short: 'TIL',
    badgeClass: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    icon: <Lightbulb className="h-3 w-3" />,
  },
  stuck: {
    label: 'Butuh Diskusi',
    short: 'DISKUSI',
    badgeClass: 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300',
    icon: <HelpCircle className="h-3 w-3" />,
  },
};

function formatDate(raw: string): string {
  const parsed = new Date(raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`);
  if (Number.isNaN(parsed.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

export default function DevlogFeed({
  initialItems,
  viewer,
  viewerProjects,
  isAdmin = false,
}: Props) {
  const [items, setItems] = useState<DevlogItem[]>(initialItems);
  const [filterMood, setFilterMood] = useState<DevlogMood | 'all'>('all');
  const [mood, setMood] = useState<DevlogMood>('shipping');
  const [projectId, setProjectId] = useState('');
  const [location, setLocation] = useState('');
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displayed = useMemo(() => {
    if (filterMood === 'all') return items;
    return items.filter((item) => item.mood === filterMood);
  }, [items, filterMood]);

  async function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    if (!viewer) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/devlogs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          mood,
          projectId: projectId ? Number(projectId) : null,
          location,
          content,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; items?: DevlogItem[] };
      if (!res.ok || !json.ok || !json.items) {
        setError(json.error || 'Gagal memposting devlog.');
        return;
      }
      setItems(json.items);
      setContent('');
      setLocation('');
      setProjectId('');
    } catch {
      setError('Gagal menghubungi server.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/devlogs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; items?: DevlogItem[] };
      if (!res.ok || !json.ok || !json.items) {
        setError(json.error || 'Gagal menghapus devlog.');
        return;
      }
      setItems(json.items);
    } catch {
      setError('Gagal menghubungi server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Post Composer */}
      {viewer ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-zinc-200 bg-white/95 p-6 shadow-sm dark:border-white/10 dark:bg-zinc-950/85 dark:shadow-none"
        >
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(MOOD_META) as DevlogMood[]).map((key) => {
              const meta = MOOD_META[key];
              const active = mood === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMood(key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-bold transition-all ${
                    active
                      ? `${meta.badgeClass} ring-1 ring-current`
                      : 'border-zinc-200 text-zinc-600 hover:border-zinc-400 dark:border-white/10 dark:text-zinc-400'
                  }`}
                >
                  {meta.icon}
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>

          <textarea
            required
            minLength={6}
            maxLength={280}
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              mood === 'wfc'
                ? 'Contoh: Lagi WFC di kopi area Galuh Mas sampai jam 5 sore, merapat yang mau ngobrol kode...'
                : 'Lagi ngoprek apa hari ini? Ceritakan progres, temuan baru, atau kendala singkatmu (6–280 karakter)...'
            }
            className="mt-3.5 w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100"
          />

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={48}
              placeholder="Lokasi / Spot (opsional, mis. Galuh Mas, Remote)"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
            />
            {viewerProjects.length > 0 && (
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                aria-label="Tautkan project showcase"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
              >
                <option value="">Tautkan project Showcase (opsional)</option>
                {viewerProjects.map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {error && (
            <p className="mt-2.5 font-mono text-xs text-rose-600 dark:text-rose-400">{error}</p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200/80 pt-3.5 dark:border-white/10">
            <span className="font-mono text-[11px] text-zinc-500">
              @{viewer.username} · {content.length}/280
            </span>
            <button
              type="submit"
              disabled={busy || content.trim().length < 6}
              className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-5 py-2 font-mono text-xs font-bold uppercase text-white transition-colors hover:bg-emerald-600 disabled:opacity-50 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
            >
              <Send className="h-3.5 w-3.5" />
              {busy ? 'Memposting...' : 'Post Devlog'}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-dashed border-zinc-300 bg-white/75 p-6 dark:border-white/15 dark:bg-zinc-950/60">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              SHARE YOUR BUILD LOG
            </p>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Login dengan GitHub untuk membagikan progres ngoding, spot WFC, atau diskusi singkat dengan developer Karawang.
            </p>
          </div>
          <a
            href="/api/auth/login"
            className="rounded-full bg-zinc-950 px-5 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950"
          >
            Login GitHub →
          </a>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterMood('all')}
          className={`rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-bold transition-colors ${
            filterMood === 'all'
              ? 'border-zinc-950 bg-zinc-950 text-emerald-400 dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
              : 'border-zinc-200 bg-white/80 text-zinc-600 hover:border-emerald-500/50 dark:border-white/10 dark:bg-zinc-950/70 dark:text-zinc-300'
          }`}
        >
          Semua ({items.length})
        </button>
        {(Object.keys(MOOD_META) as DevlogMood[]).map((key) => {
          const meta = MOOD_META[key];
          const count = items.filter((i) => i.mood === key).length;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilterMood(filterMood === key ? 'all' : key)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                filterMood === key
                  ? 'border-zinc-950 bg-zinc-950 text-emerald-400 dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                  : 'border-zinc-200 bg-white/80 text-zinc-600 hover:border-emerald-500/50 dark:border-white/10 dark:bg-zinc-950/70 dark:text-zinc-300'
              }`}
            >
              {meta.icon}
              <span>{meta.label}</span>
              <span className="opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Feed Timeline */}
      <div className="space-y-4">
        {displayed.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-zinc-300 p-10 text-center font-mono text-xs text-zinc-500 dark:border-white/15">
            Belum ada devlog di kategori ini. Jadilah yang pertama posting progres hari ini!
          </div>
        ) : (
          displayed.map((item) => {
            const meta = MOOD_META[item.mood] ?? MOOD_META.shipping;
            const canDelete = Boolean(viewer && (viewer.id === item.member_id || isAdmin));
            return (
              <article
                key={item.id}
                className="rounded-3xl border border-zinc-200 bg-white/95 p-5 shadow-sm transition-colors hover:border-emerald-500/40 dark:border-white/10 dark:bg-zinc-950/85 dark:shadow-none"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <a href={`/u/${encodeURIComponent(item.username)}`}>
                      <img
                        src={item.avatar_url || `https://github.com/${item.username}.png`}
                        alt={item.username}
                        className="h-10 w-10 rounded-full border border-zinc-200 object-cover dark:border-white/10"
                      />
                    </a>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`/u/${encodeURIComponent(item.username)}`}
                          className="text-sm font-bold text-zinc-950 hover:text-emerald-600 dark:text-zinc-50 dark:hover:text-emerald-400"
                        >
                          {item.name || item.username}
                        </a>
                        <span className="font-mono text-xs text-zinc-500">@{item.username}</span>
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase ${meta.badgeClass}`}>
                          {meta.icon}
                          <span>{meta.short}</span>
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2.5 font-mono text-[10.5px] text-zinc-400">
                        <span>{formatDate(item.created_at)} WIB</span>
                        {item.location && (
                          <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                            <MapPin className="h-3 w-3 text-emerald-500" />
                            {item.location}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {canDelete && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(item.id)}
                      title="Hapus devlog"
                      className="rounded-full p-1.5 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                  {item.content}
                </p>

                {item.project_name && (
                  <div className="mt-3">
                    <a
                      href={
                        item.landing_slug
                          ? `/p/${encodeURIComponent(item.landing_slug)}`
                          : `/showcase`
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                    >
                      <span>Project: {item.project_name}</span>
                      <span>↗</span>
                    </a>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
