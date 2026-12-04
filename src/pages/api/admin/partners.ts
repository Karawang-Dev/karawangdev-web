import type { APIRoute } from 'astro';
import {
  cleanHttpUrl,
  cleanOptionalText,
  cleanRequiredText,
  jsonResponse,
  requireAdminApi,
} from '../../../lib/admin';
import {
  deleteAdminPartner,
  getAdminDashboardData,
  saveAdminPartner,
} from '../../../lib/db';

interface PartnerPayload {
  action?: unknown;
  id?: unknown;
  name?: unknown;
  logo_url?: unknown;
  website_url?: unknown;
  category?: unknown;
  description?: unknown;
  is_active?: unknown;
}

const ALLOWED_CATEGORIES = new Set(['community', 'campus', 'coworking', 'company', 'media']);

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const guard = await requireAdminApi(cookies, locals.runtime?.env);
  if (!guard.ok) return guard.response;

  let body: PartnerPayload;
  try {
    body = (await request.json()) as PartnerPayload;
  } catch {
    return jsonResponse({ error: 'Format payload tidak valid.' }, 400);
  }

  const action = String(body.action ?? 'save').trim().toLowerCase();
  const id = body.id !== undefined && body.id !== null ? Number(body.id) : undefined;

  try {
    if (action === 'delete') {
      if (!id || !Number.isInteger(id) || id <= 0) {
        return jsonResponse({ error: 'ID partner tidak valid.' }, 400);
      }
      await deleteAdminPartner(guard.db, id);
      const data = await getAdminDashboardData(guard.db);
      return jsonResponse({ ok: true, data });
    }

    const name = cleanRequiredText(body.name, 80);
    if (!name) {
      return jsonResponse({ error: 'Nama partner wajib diisi.' }, 400);
    }

    const categoryRaw = cleanRequiredText(body.category, 30).toLowerCase();
    const category = ALLOWED_CATEGORIES.has(categoryRaw) ? categoryRaw : 'community';

    const logoRaw = cleanRequiredText(body.logo_url, 240);
    const websiteRaw = cleanRequiredText(body.website_url, 240);
    if (logoRaw && !cleanHttpUrl(logoRaw)) {
      return jsonResponse({ error: 'Logo URL harus diawali http:// atau https://' }, 400);
    }
    if (websiteRaw && !cleanHttpUrl(websiteRaw)) {
      return jsonResponse({ error: 'Website URL harus diawali http:// atau https://' }, 400);
    }

    await saveAdminPartner(guard.db, {
      id: id && Number.isInteger(id) && id > 0 ? id : undefined,
      name,
      logoUrl: cleanHttpUrl(logoRaw),
      websiteUrl: cleanHttpUrl(websiteRaw),
      category,
      description: cleanOptionalText(body.description, 320),
      isActive: body.is_active === false || body.is_active === 0 ? 0 : 1,
    });

    const data = await getAdminDashboardData(guard.db);
    return jsonResponse({ ok: true, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return jsonResponse({ error: `Gagal menyimpan partner: ${msg}` }, 500);
  }
};
