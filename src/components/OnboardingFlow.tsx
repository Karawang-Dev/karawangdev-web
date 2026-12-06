import React, { useState } from 'react';
import { ArrowRight, Check, Compass, Globe, Home, Loader2, MapPin, Sparkles } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import {
  getMemberAffiliation,
  KARAWANG_ZONES,
  MEMBER_AFFILIATIONS,
  type MemberAffiliationKey,
} from '../lib/member';

interface OnboardingFlowProps {
  username: string;
  displayName: string;
  avatarUrl: string;
  memberCode: string;
  memberNumber: string;
  initialAffiliation: string | null;
  initialZone: string;
  initialRole: string;
  initialSkills: string;
  initialBio: string;
  nextPath: string | null;
}

const AFFILIATION_ICONS: Record<MemberAffiliationKey, React.ReactNode> = {
  native: <Home className="h-4 w-4 text-emerald-500" />,
  resident: <Compass className="h-4 w-4 text-amber-500" />,
  remote: <Globe className="h-4 w-4 text-cyan-500" />,
};

export default function OnboardingFlow({
  username,
  displayName,
  avatarUrl,
  memberCode,
  memberNumber,
  initialAffiliation,
  initialZone,
  initialRole,
  initialSkills,
  initialBio,
  nextPath,
}: OnboardingFlowProps) {
  const validInitial = getMemberAffiliation(initialAffiliation)?.key ?? null;
  const [affiliation, setAffiliation] = useState<MemberAffiliationKey | null>(validInitial);
  const [zone, setZone] = useState(
    initialZone || (validInitial === 'remote' ? 'Luar Karawang' : 'Karawang')
  );
  const [role, setRole] = useState(initialRole);
  const [skills, setSkills] = useState(initialSkills);
  const [bio, setBio] = useState(initialBio);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const destination =
    nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')
      ? nextPath
      : `/u/${encodeURIComponent(username)}`;

  const handleSelectAffiliation = (key: MemberAffiliationKey) => {
    setAffiliation(key);
    const meta = MEMBER_AFFILIATIONS.find((item) => item.key === key);
    if (!meta) return;

    if (key === 'remote') {
      setZone('Luar Karawang');
    } else if (zone === 'Luar Karawang' || !zone) {
      setZone(meta.defaultZone);
    }
  };

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          affiliation,
          zone,
          role,
          skills,
          bio,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal menyimpan onboarding.');
      }

      window.location.href = destination;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan.');
      setSaving(false);
    }
  };

  const selectedMeta = MEMBER_AFFILIATIONS.find((item) => item.key === affiliation) ?? null;

  return (
    <Card className="border-zinc-200 bg-white/95 p-6 shadow-lg shadow-zinc-900/5 dark:border-white/10 dark:bg-zinc-950/95 dark:shadow-none sm:p-8">
      {/* Header Member Identity */}
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 dark:border-white/10 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <img
            src={avatarUrl}
            alt={displayName}
            width={56}
            height={56}
            className="h-14 w-14 shrink-0 rounded-2xl border border-zinc-200 object-cover dark:border-white/15"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-3 w-3" />
                {memberCode}
              </span>
              <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                Member {memberNumber}
              </span>
            </div>
            <h2 className="mt-1.5 text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-2xl">
              Halo, {displayName}!
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              @{username} · Lengkapi konteks profilmu sebentar (kurang dari 30 detik, bisa diubah kapan saja).
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-7">
        {/* Step 1: Status Keterhubungan Karawang */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
              01 // Hubungan dengan Karawang
            </label>
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Opsional · Bantu konteks meetup &amp; direktori
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            {MEMBER_AFFILIATIONS.map((item) => {
              const active = affiliation === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSelectAffiliation(item.key)}
                  aria-pressed={active}
                  className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? 'border-emerald-500 bg-emerald-500/10 shadow-sm dark:border-emerald-400/70'
                      : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-300 dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-white/25'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 bg-white dark:border-white/10 dark:bg-zinc-900">
                        {AFFILIATION_ICONS[item.key]}
                      </span>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          active
                            ? 'border-emerald-500 bg-emerald-500 text-zinc-950'
                            : 'border-zinc-300 dark:border-zinc-700'
                        }`}
                      >
                        {active && <Check className="h-3 w-3 stroke-[2.5]" />}
                      </span>
                    </div>
                    <p className="mt-3 text-sm font-bold text-zinc-950 dark:text-zinc-50">
                      {item.label}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {item.description}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex w-fit rounded-md border border-zinc-200/80 bg-white/80 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-700 dark:border-white/10 dark:bg-black/40 dark:text-zinc-300">
                    {item.badgeCode}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Zona, Role & Stack */}
        <div className="grid grid-cols-1 gap-4 border-t border-zinc-200 pt-6 dark:border-white/10 sm:grid-cols-2">
          <div>
            <label
              htmlFor="onboarding-zone"
              className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
            >
              <MapPin className="h-3 w-3 text-emerald-500" />
              {selectedMeta?.key === 'remote' ? 'Domisili / Zona' : 'Zona / Kecamatan Karawang'}
            </label>
            <select
              id="onboarding-zone"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-100 dark:focus:border-emerald-400"
            >
              {KARAWANG_ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="onboarding-role"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
            >
              Role / Kesibukan Saat Ini
            </label>
            <Input
              id="onboarding-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              maxLength={60}
              placeholder="Misal: Fullstack Engineer, Mahasiswa Unsika"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="onboarding-skills"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
            >
              Tech Stack / Minat (pisahkan dengan koma)
            </label>
            <Input
              id="onboarding-skills"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              maxLength={140}
              placeholder="TypeScript, Go, Next.js, Docker, IoT"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="onboarding-bio"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
            >
              Bio Singkat (opsional)
            </label>
            <textarea
              id="onboarding-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={220}
              placeholder="Lagi ngulik apa atau ingin kenalan di bidang apa?"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-emerald-400"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 font-mono text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-zinc-200 pt-5 dark:border-white/10 sm:flex-row sm:items-center">
          <a
            href={destination}
            className="inline-flex items-center justify-center rounded-full px-4 py-2 font-mono text-xs text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            Lewati dulu, isi nanti →
          </a>

          <Button type="submit" disabled={saving} className="gap-2 rounded-full px-6">
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ArrowRight className="h-3.5 w-3.5" />
            )}
            Simpan &amp; Lanjutkan
          </Button>
        </div>
      </form>
    </Card>
  );
}
