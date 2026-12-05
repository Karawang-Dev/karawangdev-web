export const SITE_DOMAIN = 'karawangdev.com';
export const SITE_ORIGIN = 'https://karawangdev.com';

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
