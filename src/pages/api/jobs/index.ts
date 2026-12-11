import type { APIRoute } from 'astro';
import { getSessionUser } from '../../../lib/auth';
import { cleanHttpUrl } from '../../../lib/admin';
import {
  createCommunityJob,
  getCommunityJobById,
  getPublicJobs,
  isMemberAdmin,
  updateCommunityJobStatus,
  type JobType,
  type WorkMode,
} from '../../../lib/db';
import {
  notifyDiscordJobApproved,
  notifyDiscordJobSubmitted,
  scheduleDiscordTask,
} from '../../../lib/discord';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

const VALID_JOB_TYPES = new Set<JobType>(['fulltime', 'parttime', 'freelance', 'internship']);
const VALID_WORK_MODES = new Set<WorkMode>(['onsite', 'hybrid', 'remote']);

export const GET: APIRoute = async ({ locals }) => {
  const db = locals.runtime?.env?.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'Database belum siap.' }), {
      status: 500,
      headers: JSON_HEADERS,
    });
  }
  const jobs = await getPublicJobs(db);
  return new Response(JSON.stringify({ ok: true, jobs }), {
    status: 200,
    headers: JSON_HEADERS,
  });
};

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const env = locals.runtime?.env;
  if (!env?.DB || !env?.SESSION_SECRET) {
    return new Response(JSON.stringify({ error: 'Server belum dikonfigurasi.' }), {
      status: 500,
      headers: JSON_HEADERS,
    });
  }

  const user = await getSessionUser(cookies, env.SESSION_SECRET);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Login dengan GitHub dulu untuk mengirim lowongan.' }), {
      status: 401,
      headers: JSON_HEADERS,
    });
  }

  let body: {
    action?: unknown;
    id?: unknown;
    title?: unknown;
    company_name?: unknown;
    job_type?: unknown;
    work_mode?: unknown;
    location?: unknown;
    salary_range?: unknown;
    tech_stack?: unknown;
    description?: unknown;
    apply_url?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return new Response(JSON.stringify({ error: 'Format payload tidak valid.' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const action = String(body.action ?? 'create').trim().toLowerCase();
  const isAdmin = await isMemberAdmin(env.DB, user.id);

  if (action === 'close') {
    const jobId = Number(body.id);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      return new Response(JSON.stringify({ error: 'ID lowongan tidak valid.' }), {
        status: 400,
        headers: JSON_HEADERS,
      });
    }
    const existing = await getCommunityJobById(env.DB, jobId);
    if (!existing) {
      return new Response(JSON.stringify({ error: 'Lowongan tidak ditemukan.' }), {
        status: 404,
        headers: JSON_HEADERS,
      });
    }
    if (!isAdmin && existing.posted_by_member_id !== user.id) {
      return new Response(JSON.stringify({ error: 'Bukan pemilik lowongan ini.' }), {
        status: 403,
        headers: JSON_HEADERS,
      });
    }
    await updateCommunityJobStatus(env.DB, jobId, 'closed');
    const jobs = await getPublicJobs(env.DB);
    return new Response(JSON.stringify({ ok: true, jobs }), {
      status: 200,
      headers: JSON_HEADERS,
    });
  }

  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
  const companyName = typeof body.company_name === 'string' ? body.company_name.trim().slice(0, 100) : '';
  const location =
    typeof body.location === 'string' && body.location.trim()
      ? body.location.trim().slice(0, 80)
      : 'Karawang';
  const salaryRange =
    typeof body.salary_range === 'string' && body.salary_range.trim()
      ? body.salary_range.trim().slice(0, 80)
      : null;
  const techStack =
    typeof body.tech_stack === 'string' && body.tech_stack.trim()
      ? body.tech_stack.trim().slice(0, 140)
      : null;
  const description = typeof body.description === 'string' ? body.description.trim().slice(0, 600) : '';
  const applyUrl = cleanHttpUrl(body.apply_url, 260);

  if (title.length < 4 || companyName.length < 2 || description.length < 15) {
    return new Response(
      JSON.stringify({ error: 'Judul, nama perusahaan/klien, dan deskripsi (min 15 karakter) wajib diisi.' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }
  if (!applyUrl) {
    return new Response(
      JSON.stringify({ error: 'Link lamaran / kontak wajib berupa URL https:// atau http://' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  const rawType = String(body.job_type ?? 'fulltime').trim().toLowerCase() as JobType;
  const jobType: JobType = VALID_JOB_TYPES.has(rawType) ? rawType : 'fulltime';

  const rawMode = String(body.work_mode ?? 'onsite').trim().toLowerCase() as WorkMode;
  const workMode: WorkMode = VALID_WORK_MODES.has(rawMode) ? rawMode : 'onsite';

  const initialStatus = isAdmin ? 'approved' : 'pending';
  await createCommunityJob(env.DB, {
    postedByMemberId: user.id,
    title,
    companyName,
    jobType,
    workMode,
    location,
    salaryRange,
    techStack,
    description,
    applyUrl,
    status: initialStatus,
  });

  if (isAdmin) {
    scheduleDiscordTask(
      locals,
      notifyDiscordJobApproved(env, {
        title,
        companyName,
        jobType,
        workMode,
        location,
        salaryRange,
        applyUrl,
      })
    );
  } else {
    scheduleDiscordTask(
      locals,
      notifyDiscordJobSubmitted(env, {
        title,
        companyName,
        jobType,
        workMode,
        location,
        postedByUsername: user.username,
      })
    );
  }

  const jobs = await getPublicJobs(env.DB);
  return new Response(
    JSON.stringify({
      ok: true,
      pending: !isAdmin,
      jobs,
    }),
    {
      status: 201,
      headers: JSON_HEADERS,
    }
  );
};
