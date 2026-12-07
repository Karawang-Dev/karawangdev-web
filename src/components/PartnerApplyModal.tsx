import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Handshake, Loader2, X } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';

const CATEGORIES = [
  { id: 'community', label: 'Komunitas Tech' },
  { id: 'campus', label: 'Kampus / HMJ IT' },
  { id: 'coworking', label: 'Coworking / Venue' },
  { id: 'company', label: 'Tech Company' },
  { id: 'media', label: 'Media Partner' },
] as const;

export default function PartnerApplyModal() {
  const [open, setOpen] = useState(false);
  const [organizationName, setOrganizationName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactHandle, setContactHandle] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [category, setCategory] = useState('community');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onOpen = () => {
      setDone(false);
      setError('');
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('partner-apply:open', onOpen);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('partner-apply:open', onOpen);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/partners/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationName,
          contactName,
          contactHandle,
          websiteUrl,
          category,
          notes,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal mengirim pengajuan.');
      }

      setDone(true);
      setOrganizationName('');
      setContactName('');
      setContactHandle('');
      setWebsiteUrl('');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-zinc-950"
          >
            <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-white/10">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
                  <Handshake className="h-3.5 w-3.5" />
                  PARTNERSHIP // KARAWANGDEV
                </p>
                <h3 className="mt-1 text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                  Ajukan Jadi Community Partner
                </h3>
                <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                  Untuk komunitas tech, kampus IT, coworking space, atau event kolaborasi di Karawang &amp; sekitarnya.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup formulir partner"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:border-white/10 dark:hover:bg-white/10 dark:hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {done ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
                <h4 className="mt-3 text-base font-bold text-zinc-950 dark:text-zinc-50">
                  Pengajuan Diterima!
                </h4>
                <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Data kolaborasi sudah tersimpan di sistem KarawangDev. Tim kami akan menghubungi lewat kontak yang dicantumkan, atau bisa langsung kirim email ke{' '}
                  <a
                    href="mailto:halo@karawangdev.com"
                    className="font-mono text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    halo@karawangdev.com
                  </a>{' '}
                  atau DM ke{' '}
                  <a
                    href="https://instagram.com/karawangdev"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    @karawangdev
                  </a>
                  .
                </p>
                <Button type="button" onClick={() => setOpen(false)} className="mt-6 rounded-full">
                  Selesai
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10.5px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                      Nama Komunitas / Instansi *
                    </label>
                    <Input
                      required
                      maxLength={80}
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      placeholder="Misal: HMJ Teknik Informatika..."
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10.5px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                      Kategori
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-100"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10.5px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                      Nama PIC *
                    </label>
                    <Input
                      required
                      maxLength={60}
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Nama kontak"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10.5px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                      Kontak (WA / IG / Email) *
                    </label>
                    <Input
                      required
                      maxLength={100}
                      value={contactHandle}
                      onChange={(e) => setContactHandle(e.target.value)}
                      placeholder="@ig atau 08xxx / email"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10.5px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    Website / Sosmed Link (opsional)
                  </label>
                  <Input
                    type="url"
                    maxLength={200}
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10.5px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    Rencana Kolaborasi / Event *
                  </label>
                  <textarea
                    required
                    rows={3}
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ceritakan singkat kolaborasi atau info event yang mau ditayangkan di halaman Events KarawangDev..."
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                  />
                </div>

                {error && (
                  <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 font-mono text-xs text-rose-600 dark:text-rose-300">
                    {error}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5 border-t border-zinc-200 pt-4 dark:border-white/10">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Batal
                  </Button>
                  <Button type="submit" disabled={submitting} className="gap-2 rounded-full">
                    {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Kirim Pengajuan
                  </Button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
