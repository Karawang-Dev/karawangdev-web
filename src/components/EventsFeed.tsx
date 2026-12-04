import React, { useMemo, useState } from 'react';
import { AlertTriangle, Calendar, CalendarPlus, Download, ExternalLink, Handshake, MapPin, Sparkles } from 'lucide-react';
import type { EventItem } from '../lib/db';

interface EventsFeedProps {
  events: EventItem[];
}

type EventFilter = 'all' | 'official' | 'partner';

function parseEventStart(raw: string): Date | null {
  const normalized = raw.trim().replace(/\s*WIB$/i, '+07:00').replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})/, '$1T$2:00');
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

function toIcsUtcStamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function buildGoogleCalendarUrl(event: EventItem): string | null {
  const start = parseEventStart(event.event_date);
  if (!start) return null;
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${toIcsUtcStamp(start)}/${toIcsUtcStamp(end)}`,
    details: event.registration_url ? `${event.description}\n\nDaftar: ${event.registration_url}` : event.description,
    location: event.location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadEventIcs(event: EventItem): void {
  const start = parseEventStart(event.event_date);
  if (!start) return;
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const escapeIcs = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KarawangDev//Events//ID',
    'BEGIN:VEVENT',
    `UID:kd-event-${event.id}@karawangdev.my.id`,
    `DTSTAMP:${toIcsUtcStamp(new Date())}`,
    `DTSTART:${toIcsUtcStamp(start)}`,
    `DTEND:${toIcsUtcStamp(end)}`,
    `SUMMARY:${escapeIcs(event.title)}`,
    `DESCRIPTION:${escapeIcs(event.description)}`,
    `LOCATION:${escapeIcs(event.location)}`,
    ...(event.registration_url ? [`URL:${event.registration_url}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${event.slug || `karawangdev-event-${event.id}`}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function formatEventDate(isoDate: string): string {
  const d = parseEventStart(isoDate);
  if (!d) return isoDate;
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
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
  const hasDemoEvents = useMemo(
    () => events.some((e) => Number(e.is_demo) === 1),
    [events]
  );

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

      {/* Demo Disclaimer Banner (Auto-hides once only real events remain) */}
      {hasDemoEvents && (
        <div
          role="note"
          className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Catatan: Masih Ada Data Contoh (Demo)
            </p>
            <p className="mt-0.5 text-amber-800/90 dark:text-amber-200/90">
              Agenda bertanda <span className="font-mono font-bold">DEMO / CONTOH</span> di halaman ini hanyalah simulasi placeholder untuk pratinjau katalog, bukan jadwal meetup resmi yang aktif dibuka pendaftarannya.
            </p>
          </div>
        </div>
      )}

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
            const isDemo = Number(event.is_demo) === 1;
            return (
              <article
                key={event.id}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/45 dark:border-white/10 dark:bg-zinc-950/85 dark:shadow-none dark:hover:border-emerald-400/45 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="mb-2.5 flex flex-wrap items-center gap-2">
                    {isDemo && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/50 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300">
                        <AlertTriangle className="h-3 w-3" />
                        DEMO // CONTOH AGENDA (BELUM NYATA)
                      </span>
                    )}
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
                  {isDemo ? (
                    <span className="mt-1 inline-flex items-center rounded-full border border-dashed border-amber-500/45 bg-amber-500/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                      Simulasi Demo — Pendaftaran Belum Aktif
                    </span>
                  ) : (
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 sm:justify-end">
                      {buildGoogleCalendarUrl(event) && (
                        <>
                          <a
                            href={buildGoogleCalendarUrl(event)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 font-mono text-[10px] font-semibold text-zinc-700 transition-colors hover:border-emerald-500/60 hover:text-emerald-600 dark:border-white/15 dark:text-zinc-300 dark:hover:text-emerald-400"
                            title="Tambahkan ke Google Calendar"
                          >
                            <CalendarPlus className="h-3 w-3" />
                            GCal
                          </a>
                          <button
                            type="button"
                            onClick={() => downloadEventIcs(event)}
                            className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 font-mono text-[10px] font-semibold text-zinc-700 transition-colors hover:border-emerald-500/60 hover:text-emerald-600 dark:border-white/15 dark:text-zinc-300 dark:hover:text-emerald-400"
                            title="Unduh file kalender (.ics)"
                          >
                            <Download className="h-3 w-3" />
                            .ics
                          </button>
                        </>
                      )}
                      {event.registration_url && (
                        <a
                          href={event.registration_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-zinc-300 px-3 py-1 font-mono text-[11px] font-semibold text-zinc-800 transition-colors hover:border-emerald-500/60 hover:text-emerald-600 dark:border-white/15 dark:text-zinc-200 dark:hover:border-emerald-400/50 dark:hover:text-emerald-400"
                        >
                          Info &amp; Daftar
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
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
                    {Number(event.is_demo) === 1 && (
                      <span className="rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9.5px] uppercase text-amber-800 dark:text-amber-300">
                        Contoh / Demo
                      </span>
                    )}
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
