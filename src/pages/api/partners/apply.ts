import type { APIRoute } from 'astro';
import { createPartnerApplication } from '../../../lib/db';
import { notifyDiscordPartnerApplication, scheduleDiscordTask } from '../../../lib/discord';

interface PartnerApplyPayload {
  organizationName?: unknown;
  contactName?: unknown;
  contactHandle?: unknown;
  websiteUrl?: unknown;
  category?: unknown;
  notes?: unknown;
}

const ALLOWED_CATEGORIES = new Set(['community', 'campus', 'coworking', 'company', 'media']);

export const POST: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime?.env;
  if (!env?.DB) {
    return new Response(JSON.stringify({ error: 'Database belum dikonfigurasi.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: PartnerApplyPayload;
  try {
    body = (await request.json()) as PartnerApplyPayload;
  } catch {
    return new Response(JSON.stringify({ error: 'Format payload tidak valid.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const organizationName = String(body.organizationName ?? '').trim().slice(0, 80);
  const contactName = String(body.contactName ?? '').trim().slice(0, 60);
  const contactHandle = String(body.contactHandle ?? '').trim().slice(0, 100);
  const websiteRaw = String(body.websiteUrl ?? '').trim().slice(0, 200);
  const categoryRaw = String(body.category ?? 'community').trim().toLowerCase();
  const category = ALLOWED_CATEGORIES.has(categoryRaw) ? categoryRaw : 'community';
  const notes = String(body.notes ?? '').trim().slice(0, 500);

  if (!organizationName || !contactName || !contactHandle || !notes) {
    return new Response(
      JSON.stringify({ error: 'Nama komunitas/instansi, PIC, kontak, dan rencana kolaborasi wajib diisi.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (websiteRaw && !/^https?:\/\//i.test(websiteRaw)) {
    return new Response(JSON.stringify({ error: 'URL website harus diawali http:// atau https://' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    await createPartnerApplication(env.DB, {
      organizationName,
      contactName,
      contactHandle,
      websiteUrl: websiteRaw || null,
      category,
      notes,
    });

    scheduleDiscordTask(
      locals,
      notifyDiscordPartnerApplication(env, {
        organizationName,
        contactName,
        contactHandle,
        category,
        notes,
        websiteUrl: websiteRaw || null,
      })
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return new Response(JSON.stringify({ error: `Gagal menyimpan pengajuan: ${msg}` }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
