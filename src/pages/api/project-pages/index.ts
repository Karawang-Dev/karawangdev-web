import type { APIRoute } from 'astro';
import { getSessionUser } from '../../../lib/auth';
import { deleteProjectPage, upsertProjectPage } from '../../../lib/db';
import { cleanPortfolioUrl } from '../../../lib/member';
import {
  normalizeProjectPageAccent,
  normalizeProjectPagePreset,
  serializeHighlights,
  validateProjectPageSlug,
} from '../../../lib/projectPage';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

function cleanShortText(val: unknown, maxLen: number): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : null;
}

export const POST: APIRoute = async ({ request, locals, cookies }) => {
  const env = locals.runtime?.env;
  if (!env?.DB || !env?.SESSION_SECRET) {
    return new Response(JSON.stringify({ error: 'Server belum dikonfigurasi.' }), {
      status: 500,
      headers: JSON_HEADERS,
    });
  }

  const user = await getSessionUser(cookies, env.SESSION_SECRET);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Silakan login dengan GitHub terlebih dahulu.' }), {
      status: 401,
      headers: JSON_HEADERS,
    });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return new Response(JSON.stringify({ error: 'Payload JSON tidak valid.' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const projectId = Number(body.projectId);
  if (!Number.isInteger(projectId) || projectId <= 0) {
    return new Response(JSON.stringify({ error: 'ID project tidak valid.' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const slugCheck = validateProjectPageSlug(body.slug);
  if (!slugCheck.ok) {
    return new Response(JSON.stringify({ error: slugCheck.error }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const ctaUrlCheck = cleanPortfolioUrl(body.ctaUrl);
  if (!ctaUrlCheck.ok) {
    return new Response(JSON.stringify({ error: `CTA URL: ${ctaUrlCheck.error}` }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const heroImgCheck = cleanPortfolioUrl(body.heroImageUrl);
  if (!heroImgCheck.ok) {
    return new Response(JSON.stringify({ error: `Hero Image URL: ${heroImgCheck.error}` }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const releaseUrlCheck = cleanPortfolioUrl(body.releaseUrl);
  if (!releaseUrlCheck.ok) {
    return new Response(JSON.stringify({ error: `Release URL: ${releaseUrlCheck.error}` }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const rawReadme =
    typeof body.readmeMarkdown === 'string' ? body.readmeMarkdown.trim().slice(0, 24000) : null;

  const result = await upsertProjectPage(env.DB, user.username, {
    projectId,
    slug: slugCheck.slug,
    preset: normalizeProjectPagePreset(body.preset),
    accent: normalizeProjectPageAccent(body.accent),
    tagline: cleanShortText(body.tagline, 180),
    installCmd: cleanShortText(body.installCmd, 160),
    ctaLabel: cleanShortText(body.ctaLabel, 48),
    ctaUrl: ctaUrlCheck.value,
    heroImageUrl: heroImgCheck.value,
    terminalPreview: cleanShortText(body.terminalPreview, 1200),
    highlightsJson: serializeHighlights(body.highlights),
    showReadme: body.showReadme === false || body.showReadme === 0 ? 0 : 1,
    readmeMarkdown: rawReadme && rawReadme.length > 0 ? rawReadme : null,
    latestVersion: cleanShortText(body.latestVersion, 32),
    releaseUrl: releaseUrlCheck.value,
    isPublished: body.isPublished === false || body.isPublished === 0 ? 0 : 1,
  });

  if (!result.ok) {
    return new Response(JSON.stringify({ error: result.error }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  return new Response(JSON.stringify({ ok: true, page: result.page }), {
    status: 200,
    headers: JSON_HEADERS,
  });
};

export const DELETE: APIRoute = async ({ request, locals, cookies }) => {
  const env = locals.runtime?.env;
  if (!env?.DB || !env?.SESSION_SECRET) {
    return new Response(JSON.stringify({ error: 'Server belum dikonfigurasi.' }), {
      status: 500,
      headers: JSON_HEADERS,
    });
  }

  const user = await getSessionUser(cookies, env.SESSION_SECRET);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Silakan login terlebih dahulu.' }), {
      status: 401,
      headers: JSON_HEADERS,
    });
  }

  let body: { projectId?: unknown };
  try {
    body = (await request.json()) as { projectId?: unknown };
  } catch {
    return new Response(JSON.stringify({ error: 'Payload tidak valid.' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const projectId = Number(body.projectId);
  if (!Number.isInteger(projectId) || projectId <= 0) {
    return new Response(JSON.stringify({ error: 'ID project tidak valid.' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const deleted = await deleteProjectPage(env.DB, projectId, user.username);
  if (!deleted) {
    return new Response(JSON.stringify({ error: 'Project tidak ditemukan atau bukan milik Anda.' }), {
      status: 404,
      headers: JSON_HEADERS,
    });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: JSON_HEADERS,
  });
};
