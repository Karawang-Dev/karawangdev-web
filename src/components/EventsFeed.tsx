import React, { useMemo, useState } from 'react';
import { Calendar, ExternalLink, Handshake, MapPin, Sparkles } from 'lucide-react';
import type { EventItem } from '../lib/db';

interface EventsFeedProps {
  events: EventItem[];
}

type EventFilter = 'all' | 'official' | 'partner';

function formatEventDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export default function EventsFeed({ events }: EventsFeedProps) {
  const [filter, setFilter] = useState<EventFilter>('all');

  const officialCount = useMemo(
    () => events.filter((e) => !e.partner_id).length,
    [events]
  );
  const partnerCount = useMemo(
    () => events.filter((e) => Boolean(e.partner_id)).length,
    [events]
  );

  const filtered = useMemo(() => {
    if (filter === 'official') return events.filter((e) => !e.partner_id);
    if (filter === 'partner') return events.filter((e) => Boolean(e.partner_id));
    return events;
  }, [events, filter]);

  const upcoming = filtered.filter((e) => e.status === 'upcoming');
  const past = filtered.filter((e) => e.status !== 'upcoming');

  const openPartnerModal = () => {
    window.dispatchEvent(new CustomEvent('partner-apply:open'));
  };

  return (
    <div className="mt-8">
      {/* Filter Tabs + Co-Event CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-zinc-200 bg-white/90 p-1 shadow-sm dark:border-white/10 dark:bg-zinc-950/90 dark:shadow-none">
          {(
            [
              { id: 'all', label: `Semua (${events.length})` },
              { id: 'official', label: `KarawangDev (${officialCount})` },
              { id: 'partner', label: `Community Partner (${partnerCount})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-full px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  active
                    ? 'bg-zinc-950 text-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={openPartnerModal}
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-4 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
        >
          <Handshake className="h-3.5 w-3.5" />
          Titip Event Partner +
        </button>
      </div>

      {/* Upcoming Events */}
      <div className="mt-8 space-y-4">
        {upcoming.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 p-12 text-center dark:border-white/10 dark:bg-zinc-950/40">
            <p className="font-mono text-xs text-zinc-500">
              {filter === 'partner'
                ? 'BELUM ADA AGENDA MENDATANG DARI COMMUNITY PARTNER.'
                : 'BELUM ADA AGENDA MENDATANG.'}
            </p>
            {filter === 'partner' && (
              <button
                type="button"
                onClick={openPartnerModal}
                className="mt-4 inline-flex items-center rounded-full bg-zinc-950 px-4 py-2 font-mono text-xs font-bold uppercase text-zinc-50 hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950"
              >
                Ajukan Event Komunitasmu →
              </button>
            )}
          </div>
        ) : (
          upcoming.map((event) => {
            const isPartner = Boolean(event.partner_id);
            return (
              <article
                key={event.id}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/45 dark:border-white/10 dark:bg-zinc-950/85 dark:shadow-none dark:hover:border-emerald-400/45 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="mb-2.5 flex flex-wrap items-center gap-2">
                    {isPartner ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                        <Handshake className="h-3 w-3" />
                        PARTNER // {event.partner_name || 'COMMUNITY'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        <Sparkles className="h-3 w-3" />
                        OFFICIAL // KARAWANGDEV
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">{event.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {event.description}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-2 border-t border-zinc-100 pt-3 sm:items-end sm:border-t-0 sm:pt-0 dark:border-white/5">
                  <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatEventDate(event.event_date)}
                  </p>
                  <p className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-500">
                    <MapPin className="h-3.5 w-3.5" />
                    {event.location}
                  </p>
                  {event.registration_url && (
                    <a
                      href={event.registration_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 rounded-full border border-zinc-300 px-3 py-1 font-mono text-[11px] font-semibold text-zinc-800 transition-colors hover:border-emerald-500/60 hover:text-emerald-600 dark:border-white/15 dark:text-zinc-200 dark:hover:border-emerald-400/50 dark:hover:text-emerald-400"
                    >
                      Info &amp; Daftar
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Past Events Archive */}
      {past.length > 0 && (
        <div className="mt-14">
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-500">
            Arsip Event Sebelumnya
          </h2>
          <div className="mt-4 space-y-3 opacity-85 dark:opacity-75">
            {past.map((event) => (
              <div
                key={event.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-200 bg-white/75 p-5 dark:border-white/5 dark:bg-zinc-950/55 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                      {event.title}
                    </h3>
                    {event.partner_name && (
                      <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9.5px] uppercase text-amber-700 dark:text-amber-300">
                        {event.partner_name}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500">{event.location}</p>
                </div>
                <p className="font-mono text-xs text-zinc-500">
                  {formatEventDate(event.event_date)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
