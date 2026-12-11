import React, { useEffect, useState } from 'react';
import { Bug, Flame, Handshake, Lightbulb, MessageSquarePlus, Send, Trash2 } from 'lucide-react';
import type { ProjectFeedbackItem, ProjectFeedbackTag } from '../lib/db';

interface Props {
  projectId: number;
  projectName: string;
  collabOpen?: boolean;
  initialItems: ProjectFeedbackItem[];
  viewer: {
    id: number;
    username: string;
  } | null;
  isAdmin?: boolean;
}

const TAG_META: Record<
  ProjectFeedbackTag,
  { label: string; badgeClass: string; icon: React.ReactNode }
> = {
  praise: {
    label: 'Apresiasi',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    icon: <Flame className="h-3 w-3" />,
  },
  suggestion: {
    label: 'Saran Fitur',
    badgeClass: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    icon: <Lightbulb className="h-3 w-3" />,
  },
  collab: {
    label: 'Ajukan Collab',
    badgeClass: 'border-amber-500/45 bg-amber-500/15 text-amber-800 dark:text-amber-300',
    icon: <Handshake className="h-3 w-3" />,
  },
  bug: {
    label: 'Lapor Bug',
    badgeClass: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300',
    icon: <Bug className="h-3 w-3" />,
  },
};

function formatTime(raw: string): string {
  const parsed = new Date(raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`);
  if (Number.isNaN(parsed.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export default function ProjectFeedbackPanel({
  projectId,
  projectName,
  collabOpen = false,
  initialItems,
  viewer,
  isAdmin = false,
}: Props) {
  const [items, setItems] = useState<ProjectFeedbackItem[]>(initialItems);
  const [tag, setTag] = useState<ProjectFeedbackTag>(collabOpen ? 'collab' : 'praise');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onSelectCollab = () => {
      setTag('collab');
      const textarea = document.getElementById('kd-feedback-input') as HTMLTextAreaElement | null;
      textarea?.focus();
    };
    window.addEventListener('kd-feedback:collab', onSelectCollab);
    return () => window.removeEventListener('kd-feedback:collab', onSelectCollab);
  }, []);

  async function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    if (!viewer) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/projects/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          projectId,
          tag,
          message,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; items?: ProjectFeedbackItem[] };
      if (!res.ok || !json.ok || !json.items) {
        setError(json.error || 'Gagal mengirim feedback.');
        return;
      }
      setItems(json.items);
      setMessage('');
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(feedbackId: number) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/projects/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete',
          projectId,
          feedbackId,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; items?: ProjectFeedbackItem[] };
      if (!res.ok || !json.ok || !json.items) {
        setError(json.error || 'Gagal menghapus feedback.');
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
    <section id="feedback" className="mt-14 scroll-mt-24 border-t border-zinc-200 pt-10 dark:border-white/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
            BUILDER FEEDBACK &amp; COLLAB
          </p>
          <h2 className="mt-1 text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-2xl">
            Diskusi &amp; Masukan ({items.length})
          </h2>
        </div>
      </div>

      {viewer ? (
        <form
          onSubmit={handleSubmit}
          className="mt-5 rounded-2xl border border-zinc-200 bg-white/95 p-5 shadow-sm dark:border-white/10 dark:bg-zinc-950/85 dark:shadow-none"
        >
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(TAG_META) as ProjectFeedbackTag[]).map((key) => {
              const meta = TAG_META[key];
              const active = tag === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTag(key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold transition-all ${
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
            id="kd-feedback-input"
            required
            minLength={6}
            maxLength={400}
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={
              tag === 'collab'
                ? `Ceritakan role atau kontribusi yang ingin kamu bantu untuk ${projectName}...`
                : `Tulis review, saran fitur, atau apresiasi untuk ${projectName} (6–400 karakter)...`
            }
            className="mt-3 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100"
          />

          {error && (
            <p className="mt-2 font-mono text-xs text-rose-600 dark:text-rose-400">{error}</p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-zinc-500">
              Posting sebagai <strong className="text-zinc-800 dark:text-zinc-200">@{viewer.username}</strong> · {message.length}/400
            </span>
            <button
              type="submit"
              disabled={busy || message.trim().length < 6}
              className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-4 py-2 font-mono text-xs font-bold uppercase text-white transition-colors hover:bg-emerald-600 disabled:opacity-50 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
            >
              <Send className="h-3.5 w-3.5" />
              {busy ? 'Mengirim...' : 'Kirim Feedback'}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-zinc-300 bg-white/70 p-5 dark:border-white/15 dark:bg-zinc-950/60">
          <div className="flex items-center gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
            <MessageSquarePlus className="h-4 w-4 text-emerald-500" />
            <span>Login dengan GitHub untuk memberi saran, review, atau mengajukan kolaborasi ke pembuat {projectName}.</span>
          </div>
          <a
            href="/api/auth/login"
            className="rounded-full bg-zinc-950 px-4 py-2 font-mono text-[11px] font-bold uppercase text-white hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950"
          >
            Login GitHub →
          </a>
        </div>
      )}

      {/* Feedback List */}
      <div className="mt-5 space-y-3">
        {items.length === 0 ? (
          <p className="rounded-2xl border border-zinc-200/80 bg-white/60 p-6 text-center font-mono text-xs text-zinc-500 dark:border-white/10 dark:bg-zinc-950/50">
            Belum ada feedback untuk project ini. Jadilah developer pertama yang memberi masukan!
          </p>
        ) : (
          items.map((item) => {
            const meta = TAG_META[item.tag] ?? TAG_META.praise;
            const canDelete = Boolean(viewer && (viewer.id === item.member_id || isAdmin));
            return (
              <article
                key={item.id}
                className="rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={item.avatar_url || `https://github.com/${item.username}.png`}
                      alt={item.username}
                      className="h-8 w-8 rounded-full border border-zinc-200 object-cover dark:border-white/10"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`/u/${encodeURIComponent(item.username)}`}
                          className="text-xs font-bold text-zinc-950 hover:text-emerald-600 dark:text-zinc-50 dark:hover:text-emerald-400"
                        >
                          {item.name || item.username}
                        </a>
                        <span className="font-mono text-[10.5px] text-zinc-500">@{item.username}</span>
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold ${meta.badgeClass}`}>
                          {meta.icon}
                          <span>{meta.label}</span>
                        </span>
                      </div>
                      <p className="font-mono text-[10px] text-zinc-400">{formatTime(item.created_at)}</p>
                    </div>
                  </div>

                  {canDelete && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(item.id)}
                      title="Hapus feedback"
                      className="rounded-full p-1.5 text-zinc-400 transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {item.message}
                </p>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
