import type { APIRoute } from 'astro';
import {
  cleanActionUrl,
  cleanOptionalText,
  cleanRequiredText,
  jsonResponse,
  requireAdminApi,
} from '../../../lib/admin';
import {
  deleteAdminWebRelease,
  getAdminDashboardData,
  saveAdminWebRelease,
  type WebReleaseCategory,
  type WebReleaseStatus,
} from '../../../lib/db';

interface ReleasePayload {
  action?: unknown;
  id?: unknown;
  version?: unknown;
  title?: unknown;
  summary?: unknown;
  highlights?: unknown;
  category?: unknown;
  cta_label?: unknown;
  cta_url?: unknown;
  status?: unknown;
}

const VALID_CATEGORIES = new Set<WebReleaseCategory>(['feature', 'improvement', 'fix', 'ecosystem']);
const VALID_STATUSES = new Set<WebReleaseStatus>(['draft', 'queued', 'published']);

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const guard = await requireAdminApi(cookies, locals.runtime?.env);
  if (!guard.ok) return guard.response;

  let body: ReleasePayload;
  try {
    body = (await request.json()) as ReleasePayload;
  } catch {
    return jsonResponse({ error: 'Format payload tidak valid.' }, 400);
  }

  const action = String(body.action ?? 'save').trim().toLowerCase();
  const id = body.id !== undefined && body.id !== null ? Number(body.id) : undefined;

  try {
    if (action === 'delete') {
      if (!id || !Number.isInteger(id) || id <= 0) {
        return jsonResponse({ error: 'ID release tidak valid.' }, 400);
      }
      await deleteAdminWebRelease(guard.db, id);
      const data = await getAdminDashboardData(guard.db);
      return jsonResponse({ ok: true, data });
    }

    if (action === 'set_status') {
      if (!id || !Number.isInteger(id) || id <= 0) {
        return jsonResponse({ error: 'ID release tidak valid.' }, 400);
      }
      const rawStatus = String(body.status ?? '').trim().toLowerCase() as WebReleaseStatus;
      if (!VALID_STATUSES.has(rawStatus)) {
        return jsonResponse({ error: 'Status release tidak valid.' }, 400);
      }
      await guard.db
        .prepare(
          `UPDATE web_releases
           SET status = ?,
               published_at = CASE WHEN ? = 'published' THEN COALESCE(published_at, datetime('now')) ELSE NULL END,
               updated_at = datetime('now')
           WHERE id = ?`
        )
        .bind(rawStatus, rawStatus, id)
        .run();
      const data = await getAdminDashboardData(guard.db);
      return jsonResponse({ ok: true, data });
    }

    const version = cleanRequiredText(body.version, 32);
    const title = cleanRequiredText(body.title, 140);
    const summary = cleanRequiredText(body.summary, 600);
    const highlights = cleanRequiredText(body.highlights, 2000);

    if (!version || !title || !summary) {
      return jsonResponse(
        { error: 'Versi, judul update, dan ringkasan wajib diisi.' },
        400
      );
    }

    const rawCategory = String(body.category ?? 'feature').trim().toLowerCase() as WebReleaseCategory;
    const category: WebReleaseCategory = VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'feature';

    const rawStatus = String(body.status ?? 'queued').trim().toLowerCase() as WebReleaseStatus;
    const status: WebReleaseStatus = VALID_STATUSES.has(rawStatus) ? rawStatus : 'queued';

    const ctaLabel = cleanOptionalText(body.cta_label, 48);
    const rawCtaUrl = cleanOptionalText(body.cta_url, 240);
    const ctaUrl = rawCtaUrl ? cleanActionUrl(rawCtaUrl, 240) : null;
    if (rawCtaUrl && !ctaUrl) {
      return jsonResponse(
        { error: 'CTA URL harus berupa path internal (/...) atau URL https://...' },
        400
      );
    }

    await saveAdminWebRelease(guard.db, {
      id: id && Number.isInteger(id) && id > 0 ? id : undefined,
      version,
      title,
      summary,
      highlights,
      category,
      ctaLabel,
      ctaUrl,
      status,
    });

    const data = await getAdminDashboardData(guard.db);
    return jsonResponse({ ok: true, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return jsonResponse({ error: `Gagal menyimpan changelog: ${msg}` }, 500);
  }
};
