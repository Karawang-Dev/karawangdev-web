import type { APIRoute } from 'astro';
import {
  cleanActionUrl,
  cleanOptionalText,
  cleanRequiredText,
  jsonResponse,
  requireCronOrAdmin,
} from '../../../lib/admin';
import {
  getAdminDashboardData,
  getQueuedWebReleases,
  hasWebReleaseForCommitOrVersion,
  saveAdminWebRelease,
  type WebReleaseCategory,
} from '../../../lib/db';
import { sendWebReleaseAnnouncementToDiscord } from '../../../lib/discord';

interface AutoReleasePayload {
  version?: unknown;
  title?: unknown;
  summary?: unknown;
  highlights?: unknown;
  category?: unknown;
  cta_label?: unknown;
  cta_url?: unknown;
  source_commit?: unknown;
}

interface AnnouncementPayload {
  id?: unknown;
  autoRelease?: AutoReleasePayload;
}

const VALID_CATEGORIES = new Set<WebReleaseCategory>(['feature', 'improvement', 'fix', 'ecosystem']);

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const auth = await requireCronOrAdmin(request, cookies, locals.runtime?.env);
  if (!auth.ok) return auth.response;

  let releaseId: number | undefined;
  let autoRelease: AutoReleasePayload | undefined;

  try {
    const raw = await request.text();
    if (raw.trim()) {
      const parsed = JSON.parse(raw) as AnnouncementPayload;
      if (parsed.id !== undefined && parsed.id !== null && String(parsed.id).trim() !== '') {
        const candidate = Number(parsed.id);
        if (!Number.isInteger(candidate) || candidate <= 0) {
          return jsonResponse({ error: 'ID release tidak valid.' }, 400);
        }
        releaseId = candidate;
      }
      if (parsed.autoRelease && typeof parsed.autoRelease === 'object') {
        autoRelease = parsed.autoRelease;
      }
    }
  } catch {
    return jsonResponse({ error: 'Format payload tidak valid.' }, 400);
  }

  // If no specific releaseId and no manual queued items exist, accept auto-collected git release
  if (!releaseId && autoRelease) {
    const existingQueued = await getQueuedWebReleases(auth.db);
    if (existingQueued.length === 0) {
      const version = cleanRequiredText(autoRelease.version, 32);
      const title = cleanRequiredText(autoRelease.title, 140);
      const summary = cleanRequiredText(autoRelease.summary, 600);
      const highlights = cleanRequiredText(autoRelease.highlights, 2000);
      const sourceCommit = cleanOptionalText(autoRelease.source_commit, 64);

      if (version && title && summary) {
        const alreadyExists = await hasWebReleaseForCommitOrVersion(
          auth.db,
          sourceCommit,
          version
        );
        if (alreadyExists) {
          return jsonResponse({
            ok: true,
            skipped: true,
            count: 0,
            versions: [],
            reason: 'already_announced',
          });
        }

        const rawCategory = String(autoRelease.category ?? 'feature')
          .trim()
          .toLowerCase() as WebReleaseCategory;
        const category: WebReleaseCategory = VALID_CATEGORIES.has(rawCategory)
          ? rawCategory
          : 'feature';
        const ctaLabel = cleanOptionalText(autoRelease.cta_label, 48);
        const ctaUrl = cleanActionUrl(autoRelease.cta_url, 240);

        await saveAdminWebRelease(auth.db, {
          version,
          title,
          summary,
          highlights,
          category,
          ctaLabel,
          ctaUrl,
          status: 'queued',
          sourceCommit,
        });
      }
    }
  }

  const result = await sendWebReleaseAnnouncementToDiscord(auth.env, auth.db, { releaseId });
  if (!result.ok) {
    return jsonResponse(
      { error: result.error || 'Gagal mengirim pengumuman update web ke Discord.' },
      502
    );
  }

  const data = auth.viaCron ? undefined : await getAdminDashboardData(auth.db);

  return jsonResponse({
    ok: true,
    skipped: Boolean(result.skipped),
    count: result.count,
    versions: result.versions,
    ...(data ? { data } : {}),
  });
};
