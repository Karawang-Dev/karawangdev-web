import { defineMiddleware } from 'astro:middleware';
import { handleWellKnownRequest, PUBLIC_DISCOVERY_LINK_HEADER } from './lib/agentDiscovery';
import { setReferralCookie } from './lib/auth';
import { REDIRECT_TO_PRIMARY_HOSTS, SITE_DOMAIN } from './lib/site';

const CACHEABLE_HTML_EXACT = new Set([
  '/',
  '/manifesto',
  '/showcase',
  '/leaderboard',
  '/events',
  '/milestones',
  '/tree',
]);

const CACHEABLE_MACHINE_EXACT = new Set([
  '/sitemap.xml',
  '/llms.txt',
  '/llms-full.txt',
  '/openapi.json',
  '/api/v1/community.json',
  '/.well-known/agent-card.json',
  '/.well-known/security.txt',
]);

function getEdgeCacheTtl(pathname: string): number {
  if (CACHEABLE_MACHINE_EXACT.has(pathname)) return 300;
  if (
    CACHEABLE_HTML_EXACT.has(pathname) ||
    pathname.startsWith('/u/') ||
    pathname.startsWith('/p/') ||
    pathname.startsWith('/events/')
  ) {
    return 45;
  }
  return 0;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { url, request } = context;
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

  const cookieHeader = request.headers.get('cookie') || '';
  const hasPersonalState =
    cookieHeader.includes('kd_session=') ||
    cookieHeader.includes('kd_ref=') ||
    cookieHeader.includes('kd_voter_id=');

  const edgeCache =
    typeof caches !== 'undefined'
      ? (caches as CacheStorage & { default?: Cache }).default
      : undefined;
  const edgeTtl = getEdgeCacheTtl(url.pathname);
  const canUseEdgeCache = Boolean(
    edgeCache &&
      edgeTtl > 0 &&
      request.method === 'GET' &&
      host === SITE_DOMAIN &&
      !url.search &&
      !hasPersonalState
  );
  const cacheKey = canUseEdgeCache ? new Request(url.toString(), { method: 'GET' }) : null;

  if (edgeCache && cacheKey) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) {
        const hitHeaders = new Headers(cached.headers);
        hitHeaders.set('X-Edge-Cache', 'HIT');
        if ((hitHeaders.get('content-type') || '').includes('text/html')) {
          hitHeaders.set('Cache-Control', 'public, max-age=0, must-revalidate');
        }
        return new Response(cached.body, {
          status: cached.status,
          statusText: cached.statusText,
          headers: hitHeaders,
        });
      }
    } catch {
      // Fall through to live SSR if Cache API lookup fails
    }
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
  const isHtml = contentType.includes('text/html');
  if (isHtml && !url.pathname.startsWith('/admin') && !url.pathname.startsWith('/api/')) {
    headers.set('Link', PUBLIC_DISCOVERY_LINK_HEADER);
  }

  // Keep *.pages.dev preview deployments out of search indexes so karawangdev.com has zero duplicate indexing.
  if (host.endsWith('.pages.dev')) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  if (hasPersonalState && isHtml && !headers.has('Cache-Control')) {
    headers.set('Cache-Control', 'private, no-store');
  }

  const shouldCacheResponse =
    Boolean(edgeCache && cacheKey) && response.status === 200 && !headers.has('set-cookie');

  if (shouldCacheResponse) {
    headers.set('X-Edge-Cache', 'MISS');
  }

  const outResponse = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });

  if (shouldCacheResponse && edgeCache && cacheKey) {
    try {
      const cacheHeaders = new Headers(outResponse.headers);
      cacheHeaders.set(
        'Cache-Control',
        `public, max-age=${edgeTtl}, stale-while-revalidate=${edgeTtl * 4}`
      );
      const cacheEntry = new Response(outResponse.clone().body, {
        status: 200,
        headers: cacheHeaders,
      });
      const runtimeCtx = (
        context.locals.runtime as { ctx?: { waitUntil?: (p: Promise<unknown>) => void } } | undefined
      )?.ctx;
      const putPromise = edgeCache.put(cacheKey, cacheEntry).catch(() => {});
      if (runtimeCtx?.waitUntil) {
        runtimeCtx.waitUntil(putPromise);
      } else {
        await putPromise;
      }
      if (isHtml) {
        outResponse.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
      }
    } catch {
      // Ignore cache write errors so live response always succeeds
    }
  }

  return outResponse;
});
