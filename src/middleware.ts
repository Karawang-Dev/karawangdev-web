import { defineMiddleware } from 'astro:middleware';
import { handleWellKnownRequest, PUBLIC_DISCOVERY_LINK_HEADER } from './lib/agentDiscovery';
import { setReferralCookie } from './lib/auth';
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

  const refParam = url.searchParams.get('ref');
  if (refParam) {
    setReferralCookie(context.cookies, refParam, url.protocol === 'https:');
  }

  const wellKnownResponse = handleWellKnownRequest(url.pathname);
  const response = wellKnownResponse ?? (await next());
  const headers = new Headers(response.headers);

  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  // Advertise /llms.txt, OpenAPI spec, and Agent Card on public HTML pages for AI agent discovery.
  const contentType = headers.get('content-type') || '';
  if (
    contentType.includes('text/html') &&
    !url.pathname.startsWith('/admin') &&
    !url.pathname.startsWith('/api/')
  ) {
    headers.set('Link', PUBLIC_DISCOVERY_LINK_HEADER);
  }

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
