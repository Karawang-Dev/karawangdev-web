import { defineMiddleware } from 'astro:middleware';
import { REDIRECT_TO_PRIMARY_HOSTS, SITE_DOMAIN } from './lib/site';

export const onRequest = defineMiddleware(async (context, next) => {
  const { url } = context;
  const host = url.hostname.toLowerCase();

  if (REDIRECT_TO_PRIMARY_HOSTS.has(host)) {
    const target = new URL(url.toString());
    target.protocol = 'https:';
    target.hostname = SITE_DOMAIN;
    target.port = '';
    return Response.redirect(target.toString(), 301);
  }

  const response = await next();
  const headers = new Headers(response.headers);

  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  // Keep *.pages.dev preview deployments out of search indexes so karawangdev.com has zero duplicate indexing.
  if (host.endsWith('.pages.dev')) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
});
