import React, { useEffect, useMemo, useState } from 'react';
import { SITE_DOMAIN, SITE_ORIGIN } from '../lib/site';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Globe,
  Handshake,
  Laptop,
  Map as MapIcon,
  MapPin,
  Mic,
  Navigation,
  Sparkles,
  Ticket,
  Users,
  XCircle,
} from 'lucide-react';
import type { SessionUser } from '../lib/auth';
import type { EventItem } from '../lib/db';
import EventVenueMap, { buildVenueMapsUrl } from './EventVenueMap';

interface EventsFeedProps {
  events: EventItem[];
  currentUser: SessionUser | null;
  singleEventMode?: boolean;
  loginNextPath?: string;
}

type OrgFilter = 'all' | 'official' | 'partner';
type FormatFilter = 'all' | 'offline' | 'online' | 'hybrid';

function parseEventStart(raw: string): Date | null {
  const normalized = raw
    .trim()
    .replace(/\s*WIB$/i, '+07:00')
    .replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})/, '$1T$2:00');
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

function toIcsUtcStamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function buildGoogleCalendarUrl(event: EventItem): string | null {
  const start = parseEventStart(event.event_date);
  if (!start) return null;
  const mins = Number(event.duration_minutes) > 0 ? Number(event.duration_minutes) : 120;
  const end = new Date(start.getTime() + mins * 60 * 1000);
  const fullLocation = [event.location, event.venue_address].filter(Boolean).join(' — ');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${toIcsUtcStamp(start)}/${toIcsUtcStamp(end)}`,
    details: event.registration_url
      ? `${event.description}\n\nDaftar / Info: ${event.registration_url}`
      : `${event.description}\n\nDetail: ${SITE_ORIGIN}/events/${event.slug}`,
    location: fullLocation,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadEventIcs(event: EventItem): void {
  const start = parseEventStart(event.event_date);
  if (!start) return;
  const mins = Number(event.duration_minutes) > 0 ? Number(event.duration_minutes) : 120;
  const end = new Date(start.getTime() + mins * 60 * 1000);
  const escapeIcs = (s: string) =>
    s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const fullLocation = [event.location, event.venue_address].filter(Boolean).join(' - ');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KarawangDev//Events//ID',
    'BEGIN:VEVENT',
    `UID:kd-event-${event.id}@${SITE_DOMAIN}`,
    `DTSTAMP:${toIcsUtcStamp(new Date())}`,
    `DTSTART:${toIcsUtcStamp(start)}`,
    `DTEND:${toIcsUtcStamp(end)}`,
    `SUMMARY:${escapeIcs(event.title)}`,
    `DESCRIPTION:${escapeIcs(event.description)}`,
    `LOCATION:${escapeIcs(fullLocation)}`,
    `URL:${SITE_ORIGIN}/events/${event.slug}`,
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
      weekday: 'short',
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

function formatBadgeMeta(format: EventItem['event_format']) {
  if (format === 'online') {
    return {
      label: 'ONLINE // REMOTE',
      icon: Globe,
      cls: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
    };
  }
  if (format === 'hybrid') {
    return {
      label: 'HYBRID // OFFLINE + ONLINE',
      icon: Laptop,
      cls: 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300',
    };
  }
  return {
    label: 'OFFLINE // KARAWANG',
    icon: MapPin,
    cls: 'border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-white/15 dark:bg-white/5 dark:text-zinc-300',
  };
}

export default function EventsFeed({
  events: initialEvents,
  currentUser,
  singleEventMode = false,
  loginNextPath = '/events',
}: EventsFeedProps) {
  const [events, setEvents] = useState<EventItem[]>(initialEvents);
  const [orgFilter, setOrgFilter] = useState<OrgFilter>('all');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [expandedMapIds, setExpandedMapIds] = useState<Record<number, boolean>>(() => {
    if (singleEventMode && initialEvents[0]) {
      return { [initialEvents[0].id]: true };
    }
    return {};
  });
  const [notesByEvent, setNotesByEvent] = useState<Record<number, string>>({});
  const [checkinInputs, setCheckinInputs] = useState<Record<number, string>>({});
  const [busyEventId, setBusyEventId] = useState<number | null>(null);
  const [checkinBanner, setCheckinBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [rsvpFeedback, setRsvpFeedback] = useState<{
    eventId: number;
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  async function submitVenueCheckin(code: string, targetEventId?: number) {
    const trimmed = code.trim();
    if (!trimmed) return;
    if (targetEventId) setBusyEventId(targetEventId);
    try {
      const res = await fetch('/api/events/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: trimmed }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        eventId?: number;
        eventTitle?: string;
        alreadyCheckedIn?: boolean;
        event?: EventItem | null;
      };
      if (!res.ok || !json.ok) {
        const msg = json.error || 'Kode check-in tidak valid.';
        if (targetEventId) {
          setRsvpFeedback({ eventId: targetEventId, type: 'err', text: msg });
        } else {
          setCheckinBanner({ type: 'err', text: msg });
        }
        return;
      }
      if (json.event && json.eventId) {
        setEvents((prev) => prev.map((item) => (item.id === json.eventId ? json.event! : item)));
      }
      const okMsg = json.alreadyCheckedIn
        ? `Kamu sudah check-in hadir di ${json.eventTitle || 'meetup ini'}!`
        : `Check-in hadir berhasil untuk ${json.eventTitle || 'meetup'}! Stempel hadir tercatat di Developer Pass kamu.`;
      if (targetEventId) {
        setRsvpFeedback({ eventId: targetEventId, type: 'ok', text: okMsg });
      } else {
        setCheckinBanner({ type: 'ok', text: okMsg });
      }
    } catch {
      const errMsg = 'Gagal terhubung ke server check-in.';
      if (targetEventId) {
        setRsvpFeedback({ eventId: targetEventId, type: 'err', text: errMsg });
      } else {
        setCheckinBanner({ type: 'err', text: errMsg });
      }
    } finally {
      if (targetEventId) setBusyEventId(null);
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramCode = params.get('checkin')?.trim();
    if (!paramCode) return;
    if (!currentUser) {
      setCheckinBanner({
        type: 'err',
        text: `Login dengan GitHub terlebih dahulu untuk menyelesaikan check-in meetup (${paramCode}).`,
      });
      return;
    }
    void submitVenueCheckin(paramCode);
    const url = new URL(window.location.href);
    url.searchParams.delete('checkin');
    window.history.replaceState({}, '', url.toString());
  }, [currentUser]);

  const officialCount = useMemo(() => events.filter((e) => !e.partner_id).length, [events]);
  const partnerCount = useMemo(() => events.filter((e) => Boolean(e.partner_id)).length, [events]);
  const hasDemoEvents = useMemo(() => events.some((e) => Number(e.is_demo) === 1), [events]);

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (orgFilter === 'official' && e.partner_id) return false;
      if (orgFilter === 'partner' && !e.partner_id) return false;
      if (formatFilter !== 'all' && e.event_format !== formatFilter) return false;
      return true;
    });
  }, [events, orgFilter, formatFilter]);

  const upcoming = singleEventMode ? filtered : filtered.filter((e) => e.status === 'upcoming');
  const past = singleEventMode ? [] : filtered.filter((e) => e.status !== 'upcoming');

  const openPartnerModal = () => {
    window.dispatchEvent(new CustomEvent('partner-apply:open'));
  };

  const toggleMap = (eventId: number) => {
    setExpandedMapIds((prev) => ({ ...prev, [eventId]: !prev[eventId] }));
  };

  async function handleRsvpAction(event: EventItem, action: 'reserve' | 'cancel') {
    setBusyEventId(event.id);
    setRsvpFeedback(null);
    try {
      const res = await fetch('/api/events/rsvp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_id: event.id,
          action,
          note: notesByEvent[event.id] ?? '',
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        assignedStatus?: 'confirmed' | 'waitlist';
        event?: EventItem | null;
      };
      if (!res.ok || !json.ok || !json.event) {
        setRsvpFeedback({
          eventId: event.id,
          type: 'err',
          text: json.error || 'Gagal memproses reservasi kursi.',
        });
        return;
      }

      setEvents((prev) => prev.map((item) => (item.id === event.id ? json.event! : item)));
      setRsvpFeedback({
        eventId: event.id,
        type: 'ok',
        text:
          action === 'cancel'
            ? 'Reservasi dibatalkan. Kuota kursi telah dilepas kembali.'
            : json.assignedStatus === 'waitlist'
              ? `Kuota penuh — kamu masuk daftar tunggu dengan kode ${json.event.my_rsvp?.ticket_code || ''}.`
              : `Kursi berhasil di-reserve! Simpan kode tiket ${json.event.my_rsvp?.ticket_code || ''}.`,
      });
    } catch {
      setRsvpFeedback({
        eventId: event.id,
        type: 'err',
        text: 'Gagal terhubung ke server RSVP.',
      });
    } finally {
      setBusyEventId(null);
    }
  }

  const renderEventCard = (event: EventItem, isArchive = false) => {
    const isPartner = Boolean(event.partner_id);
    const isDemo = Number(event.is_demo) === 1;
    const fmt = formatBadgeMeta(event.event_format);
    const FmtIcon = fmt.icon;

    const hasQuota = event.quota !== null && Number(event.quota) > 0;
    const quotaNum = hasQuota ? Number(event.quota) : null;
    const confirmed = Number(event.confirmed_count ?? 0);
    const waitlist = Number(event.waitlist_count ?? 0);
    const isFull = quotaNum !== null && confirmed >= quotaNum;
    const remaining = quotaNum !== null ? Math.max(0, quotaNum - confirmed) : null;
    const fillPct = quotaNum !== null ? Math.min(100, Math.round((confirmed / quotaNum) * 100)) : 0;

    const myRsvp = event.my_rsvp;
    const myStatus = myRsvp?.status;
    const isConfirmed = myStatus === 'confirmed';
    const isWaitlisted = myStatus === 'waitlist';

    const hasCoords = event.latitude !== null && event.longitude !== null;
    const canShowMapPanel = hasCoords || Boolean(event.maps_url) || Boolean(event.venue_address);
    const isMapOpen = Boolean(expandedMapIds[event.id]);
    const mapsHref = buildVenueMapsUrl({
      latitude: event.latitude,
      longitude: event.longitude,
      maps_url: event.maps_url,
      location: event.location,
      venue_address: event.venue_address,
    });
    const attendees = event.attendees ?? [];
    const extraAttendees = Math.max(0, confirmed - attendees.length);
    const feedback = rsvpFeedback?.eventId === event.id ? rsvpFeedback : null;

    return (
      <article
        key={event.id}
        className={`rounded-2xl border bg-white p-6 shadow-sm transition-all duration-200 dark:bg-zinc-950/85 dark:shadow-none ${
          isArchive
            ? 'border-zinc-200/80 opacity-90 dark:border-white/10'
            : 'border-zinc-200 hover:border-emerald-500/45 dark:border-white/10 dark:hover:border-emerald-400/45'
        }`}
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row">
          {/* Left Main Info */}
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {isDemo && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/50 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:border-amber-400/40 dark:text-amber-300">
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
              <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${fmt.cls}`}>
                <FmtIcon className="h-3 w-3" />
                {fmt.label}
              </span>
              {event.status !== 'upcoming' && (
                <span className="rounded-full border border-zinc-300 bg-zinc-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-zinc-600 dark:border-white/15 dark:bg-white/5 dark:text-zinc-400">
                  ARSIP SELESAI
                </span>
              )}
            </div>

            <div>
              {singleEventMode ? (
                <h2 className="text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-2xl">
                  {event.title}
                </h2>
              ) : (
                <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 sm:text-xl">
                  <a
                    href={`/events/${event.slug}`}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-emerald-600 dark:hover:text-emerald-400"
                  >
                    <span>{event.title}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 opacity-60" />
                  </a>
                </h2>
              )}
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {event.description}
              </p>
            </div>

            {/* Meta Grid: Waktu, Speaker, Lokasi & Alamat */}
            <div className="grid grid-cols-1 gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50/75 p-3.5 text-xs dark:border-white/10 dark:bg-zinc-900/50 sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                    {formatEventDate(event.event_date)}
                  </p>
                  <p className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-500">
                    <Clock className="h-3 w-3" />
                    Durasi ±{event.duration_minutes || 120} menit
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="min-w-0">
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">{event.location}</p>
                  {event.venue_address && (
                    <p className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                      {event.venue_address}
                    </p>
                  )}
                </div>
              </div>

              {event.speaker_name && (
                <div className="flex items-center gap-2 sm:col-span-2">
                  <Mic className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <p className="font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                    Pemateri / Host: <span className="font-bold">{event.speaker_name}</span>
                  </p>
                </div>
              )}
            </div>

            {/* Attendees Avatar Stack */}
            {(confirmed > 0 || waitlist > 0) && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {attendees.length > 0 && (
                  <div className="flex -space-x-2">
                    {attendees.map((att) => (
                      <a
                        key={att.username}
                        href={`/u/${att.username}`}
                        title={att.name || `@${att.username}`}
                        className="relative inline-block h-7 w-7 overflow-hidden rounded-full border-2 border-white bg-zinc-200 transition-transform hover:z-10 hover:scale-110 dark:border-zinc-950 dark:bg-zinc-800"
                      >
                        {att.avatar_url ? (
                          <img
                            src={att.avatar_url}
                            alt={att.username}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center font-mono text-[10px] font-bold uppercase text-zinc-600 dark:text-zinc-300">
                            {att.username.slice(0, 2)}
                          </span>
                        )}
                      </a>
                    ))}
                  </div>
                )}
                <p className="font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                  {confirmed > 0 ? (
                    <>
                      <span className="font-bold text-zinc-950 dark:text-zinc-100">{confirmed} developer</span>{' '}
                      sudah reserve kursi
                      {extraAttendees > 0 ? ` (+${extraAttendees} lainnya)` : ''}
                    </>
                  ) : (
                    'Belum ada peserta terdaftar'
                  )}
                  {waitlist > 0 && (
                    <span className="ml-2 text-amber-600 dark:text-amber-400">
                      · {waitlist} waitlist
                    </span>
                  )}
                </p>
              </div>
            )}
          </div>

          {/* Right Column: Kuota + Reserve Ticket + Map/Calendar Actions */}
          <div className="flex w-full shrink-0 flex-col justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-white/5 lg:w-72 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0">
            {/* Capacity / Quota Box */}
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-3.5 dark:border-white/10 dark:bg-zinc-900/60">
              <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-zinc-500">
                  <Users className="h-3.5 w-3.5 text-emerald-500" />
                  Jatah Kuota
                </span>
                {quotaNum !== null ? (
                  <span
                    className={`font-bold ${
                      isFull
                        ? 'text-red-600 dark:text-red-400'
                        : remaining !== null && remaining <= Math.max(3, Math.ceil(quotaNum * 0.2))
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {confirmed} / {quotaNum} terisi
                  </span>
                ) : (
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {confirmed} terdaftar · Bebas Kuota
                  </span>
                )}
              </div>

              {quotaNum !== null && (
                <>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isFull
                          ? 'bg-red-500'
                          : fillPct >= 80
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                  <p className="mt-1.5 font-mono text-[10px] text-zinc-500">
                    {isDemo
                      ? `Simulasi kapasitas maksimal ${quotaNum} kursi`
                      : isFull
                        ? 'Kursi penuh — pendaftar baru masuk waitlist'
                        : `Tersisa ${remaining} slot kursi`}
                  </p>
                </>
              )}
            </div>

            {/* RSVP Status & Controls */}
            {isDemo ? (
              <div className="rounded-xl border border-dashed border-amber-500/45 bg-amber-500/10 p-3 text-center font-mono text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                Simulasi Demo — Reservasi Belum Dibuka
              </div>
            ) : event.status !== 'upcoming' || Number(event.rsvp_enabled) !== 1 ? (
              <div className="space-y-2">
                {myRsvp && myRsvp.status !== 'cancelled' && (
                  <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                    Tiket kamu: <span className="font-bold">{myRsvp.ticket_code}</span> ({myRsvp.status})
                  </div>
                )}
                <div className="rounded-xl border border-zinc-200 bg-zinc-100/70 p-2.5 text-center font-mono text-[11px] text-zinc-500 dark:border-white/10 dark:bg-zinc-900">
                  {event.status !== 'upcoming' ? 'Event sudah selesai' : 'Pendaftaran ditutup'}
                </div>
              </div>
            ) : isConfirmed && myRsvp ? (
              <div className="space-y-2">
                <div className="rounded-xl border border-emerald-500/45 bg-emerald-500/10 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Kursi Terpesan
                    </span>
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-[11px] font-black text-emerald-800 dark:text-emerald-200">
                      {myRsvp.ticket_code}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-emerald-800/80 dark:text-emerald-300/80">
                    {myRsvp.attended === 1
                      ? 'Status: Sudah Check-in Hadir ✓ (Tercatat di Developer Pass)'
                      : 'Tunjukkan kode tiket ini atau masukkan kode check-in panitia di lokasi:'}
                  </p>
                  {myRsvp.attended !== 1 && (
                    <div className="mt-2 flex gap-1.5">
                      <input
                        type="text"
                        maxLength={24}
                        value={checkinInputs[event.id] ?? ''}
                        onChange={(e) =>
                          setCheckinInputs((prev) => ({
                            ...prev,
                            [event.id]: e.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="Kode venue (mis. MEETUP-12)"
                        className="w-full rounded-lg border border-emerald-500/35 bg-white px-2.5 py-1 font-mono text-[11px] uppercase text-zinc-900 placeholder:normal-case placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none dark:bg-zinc-950 dark:text-zinc-100"
                      />
                      <button
                        type="button"
                        disabled={busyEventId === event.id || !(checkinInputs[event.id] || '').trim()}
                        onClick={() => submitVenueCheckin(checkinInputs[event.id] || '', event.id)}
                        className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-white transition-colors hover:bg-emerald-500 disabled:opacity-45 dark:bg-emerald-400 dark:text-zinc-950"
                      >
                        Check-in
                      </button>
                    </div>
                  )}
                  {event.event_format !== 'offline' && (
                    <a
                      href="/go/discord"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#5865F2] px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white hover:bg-[#4752C4]"
                    >
                      Masuk Discord Stage ↗
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  disabled={busyEventId === event.id}
                  onClick={() => handleRsvpAction(event, 'cancel')}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-red-500/35 px-3 py-2 font-mono text-[11px] font-semibold text-red-600 transition-colors hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  {busyEventId === event.id ? 'Memproses...' : 'Batalkan Reservasi'}
                </button>
              </div>
            ) : isWaitlisted && myRsvp ? (
              <div className="space-y-2">
                <div className="rounded-xl border border-amber-500/45 bg-amber-500/10 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold uppercase text-amber-800 dark:text-amber-300">
                      Dalam Waitlist
                    </span>
                    <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[11px] font-black text-amber-900 dark:text-amber-200">
                      {myRsvp.ticket_code}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-amber-800/90 dark:text-amber-200/80">
                    Otomatis naik jadi peserta jika ada yang batal.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyEventId === event.id}
                  onClick={() => handleRsvpAction(event, 'cancel')}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-zinc-300 px-3 py-2 font-mono text-[11px] font-semibold text-zinc-700 hover:border-red-500/40 hover:text-red-600 disabled:opacity-50 dark:border-white/15 dark:text-zinc-300"
                >
                  Keluar Waitlist
                </button>
              </div>
            ) : !currentUser ? (
              <a
                href={`/api/auth/login?next=${encodeURIComponent(loginNextPath)}`}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-zinc-950 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
              >
                <Ticket className="h-3.5 w-3.5" />
                Login GitHub untuk Reserve
              </a>
            ) : (
              <div className="space-y-2">
                <input
                  type="text"
                  maxLength={160}
                  value={notesByEvent[event.id] ?? ''}
                  onChange={(e) =>
                    setNotesByEvent((prev) => ({ ...prev, [event.id]: e.target.value }))
                  }
                  placeholder="Catatan singkat (opsional)"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100"
                />
                <button
                  type="button"
                  disabled={busyEventId === event.id}
                  onClick={() => handleRsvpAction(event, 'reserve')}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 ${
                    isFull
                      ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                      : 'bg-zinc-950 text-white hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300'
                  }`}
                >
                  <Ticket className="h-3.5 w-3.5" />
                  {busyEventId === event.id
                    ? 'Memproses...'
                    : isFull
                      ? 'Masuk Daftar Tunggu'
                      : 'Reserve Kursi Gratis'}
                </button>
              </div>
            )}

            {feedback && (
              <p
                role="status"
                className={`rounded-lg px-2.5 py-1.5 font-mono text-[10px] leading-snug ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-red-500/15 text-red-700 dark:text-red-300'
                }`}
              >
                {feedback.text}
              </p>
            )}

            {/* Utility Row: Maps + Calendar + External Link */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {canShowMapPanel && (
                <button
                  type="button"
                  onClick={() => toggleMap(event.id)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                    isMapOpen
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-zinc-200 text-zinc-700 hover:border-emerald-500/60 hover:text-emerald-600 dark:border-white/15 dark:text-zinc-300 dark:hover:text-emerald-400'
                  }`}
                >
                  <MapIcon className="h-3 w-3" />
                  {isMapOpen ? 'Tutup Peta' : 'Lihat Peta'}
                </button>
              )}

              {(hasCoords || event.maps_url || event.event_format !== 'online') && (
                <a
                  href={mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 font-mono text-[10px] font-semibold text-zinc-700 transition-colors hover:border-emerald-500/60 hover:text-emerald-600 dark:border-white/15 dark:text-zinc-300 dark:hover:text-emerald-400"
                  title="Buka rute di Google Maps"
                >
                  <Navigation className="h-3 w-3" />
                  Maps
                </a>
              )}

              {!isDemo && buildGoogleCalendarUrl(event) && (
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

              {!isDemo && event.registration_url && (
                <a
                  href={event.registration_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 font-mono text-[10px] font-semibold text-zinc-700 transition-colors hover:border-emerald-500/60 hover:text-emerald-600 dark:border-white/15 dark:text-zinc-300 dark:hover:text-emerald-400"
                >
                  Link Info
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}

              {!singleEventMode && (
                <a
                  href={`/events/${event.slug}`}
                  className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  Detail →
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Expandable Interactive Map Panel */}
        {isMapOpen && canShowMapPanel && (
          <div className="mt-5 border-t border-zinc-100 pt-5 dark:border-white/5">
            <EventVenueMap
              latitude={event.latitude}
              longitude={event.longitude}
              title={event.title}
              location={event.location}
              venueAddress={event.venue_address}
              mapsUrl={event.maps_url}
              heightClass={singleEventMode ? 'h-80' : 'h-60'}
            />
          </div>
        )}
      </article>
    );
  };

  return (
    <div className={singleEventMode ? 'mt-6' : 'mt-8'}>
      {checkinBanner && (
        <div
          role="status"
          className={`mb-5 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 font-mono text-xs ${
            checkinBanner.type === 'ok'
              ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
          }`}
        >
          <span>{checkinBanner.text}</span>
          <button
            type="button"
            onClick={() => setCheckinBanner(null)}
            className="shrink-0 text-[10px] underline opacity-80 hover:opacity-100"
          >
            Tutup
          </button>
        </div>
      )}
      {!singleEventMode && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Organizer Filter */}
            <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-zinc-200 bg-white/90 p-1 shadow-sm dark:border-white/10 dark:bg-zinc-950/90 dark:shadow-none">
              {(
                [
                  { id: 'all', label: `Semua (${events.length})` },
                  { id: 'official', label: `KarawangDev (${officialCount})` },
                  { id: 'partner', label: `Partner (${partnerCount})` },
                ] as const
              ).map((tab) => {
                const active = orgFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setOrgFilter(tab.id)}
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

            {/* Format Filter */}
            <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-zinc-200 bg-white/90 p-1 shadow-sm dark:border-white/10 dark:bg-zinc-950/90 dark:shadow-none">
              {(
                [
                  { id: 'all', label: 'Semua Format' },
                  { id: 'offline', label: 'Offline' },
                  { id: 'online', label: 'Online' },
                  { id: 'hybrid', label: 'Hybrid' },
                ] as const
              ).map((fmt) => {
                const active = formatFilter === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setFormatFilter(fmt.id)}
                    className={`rounded-full px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                      active
                        ? 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                    }`}
                  >
                    {fmt.label}
                  </button>
                );
              })}
            </div>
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
      )}

      {/* Demo Disclaimer Banner */}
      {!singleEventMode && hasDemoEvents && (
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
              Agenda bertanda <span className="font-mono font-bold">DEMO / CONTOH</span> hanya untuk pratinjau layout peta, kuota, dan agenda—reservasi peserta dinonaktifkan sampai event resmi dipublikasikan.
            </p>
          </div>
        </div>
      )}

      {/* Upcoming Events */}
      <div className={singleEventMode ? 'space-y-4' : 'mt-8 space-y-4'}>
        {upcoming.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 p-12 text-center dark:border-white/10 dark:bg-zinc-950/40">
            <p className="font-mono text-xs text-zinc-500">
              {orgFilter === 'partner'
                ? 'BELUM ADA AGENDA MENDATANG DARI COMMUNITY PARTNER.'
                : 'BELUM ADA AGENDA MENDATANG YANG SESUAI FILTER.'}
            </p>
            {orgFilter === 'partner' && (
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
          upcoming.map((event) => renderEventCard(event, false))
        )}
      </div>

      {/* Past Events Archive */}
      {past.length > 0 && (
        <div className="mt-14">
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-500">
            Arsip Event Sebelumnya
          </h2>
          <div className="mt-4 space-y-4">
            {past.map((event) => renderEventCard(event, true))}
          </div>
        </div>
      )}
    </div>
  );
}
