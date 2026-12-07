export const SITE_DOMAIN = 'karawangdev.com';
export const SITE_ORIGIN = 'https://karawangdev.com';
export const SITE_EMAIL = 'halo@karawangdev.com';

export const REDIRECT_TO_PRIMARY_HOSTS = new Set([
  'karawangdev.my.id',
  'www.karawangdev.my.id',
  'www.karawangdev.com',
]);

/**
 * Normalizes any production hostname (`karawangdev.com`, `karawangdev.my.id`, or `www.*`)
 * to the canonical `https://karawangdev.com` origin while preserving preview and localhost URLs.
 */
export function resolveCanonicalOrigin(url: URL): string {
  const host = url.hostname.toLowerCase();
  if (
    host === SITE_DOMAIN ||
    host === 'karawangdev.my.id' ||
    host.endsWith('.karawangdev.com') ||
    host.endsWith('.karawangdev.my.id')
  ) {
    return SITE_ORIGIN;
  }
  return url.origin;
}

/**
 * Formats an event <title> within Google SERP ~60-char display bounds without losing key identity.
 */
export function formatEventSeoTitle(eventTitle: string): string {
  const withSuffix = `${eventTitle} — KarawangDev`;
  if (withSuffix.length <= 60) return withSuffix;
  if (eventTitle.length <= 60) return eventTitle;
  return `${eventTitle.slice(0, 57).trimEnd()}...`;
}

/**
 * Formats an event meta description into the optimal 130–160 char window by appending date & venue context.
 */
export function formatEventSeoDescription(event: {
  description: string;
  event_date: string;
  location: string;
}): string {
  const base = event.description.replace(/\s+/g, ' ').trim();
  const suffix = `Jadwal ${event.event_date} di ${event.location}. Cek detail venue & RSVP resmi KarawangDev.`;
  const combined = base.length >= 130 ? base : `${base} · ${suffix}`;
  if (combined.length <= 160) return combined;
  return `${combined.slice(0, 157).trimEnd()}...`;
}
