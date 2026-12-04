import React, { useEffect, useState } from 'react';
import { Check, Code2, Copy, Moon, Sparkles, Sun } from 'lucide-react';
import { Card } from './ui/card';

interface ReadmeKitProps {
  username: string;
  origin: string;
  memberCode: string;
}

type VariantKey = 'card' | 'tag' | 'built';
type SnippetMode = 'dark' | 'light' | 'auto';

const VARIANT_META: Record<VariantKey, { title: string; subtitle: string }> = {
  card: {
    title: 'Developer Pass Card',
    subtitle: 'Kartu identitas lengkap untuk bagian utama README profil GitHub',
  },
  tag: {
    title: 'Serial Member Pill',
    subtitle: 'Badge ringkas 1 baris untuk bar status di atas README profil',
  },
  built: {
    title: 'Built in Karawang Stamp',
    subtitle: 'Stempel untuk ditempel di README repository project buatanmu',
  },
};

export default function ReadmeKit({ username, origin, memberCode }: ReadmeKitProps) {
  const [variant, setVariant] = useState<VariantKey>('card');
  const [previewTheme, setPreviewTheme] = useState<'dark' | 'light'>('dark');
  const [snippetMode, setSnippetMode] = useState<SnippetMode>('auto');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const syncTheme = () => {
      setPreviewTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    };
    syncTheme();
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const profileUrl = `${origin}/u/${username}`;
  const baseBadgeUrl = `${origin}/api/badge/${username}/${variant}.svg`;
  const previewSrc = `/api/badge/${username}/${variant}.svg?theme=${previewTheme}`;

  const getSnippet = (mode: SnippetMode): string => {
    const alt = `KarawangDev ${memberCode} (@${username})`;
    if (mode === 'auto') {
      return [
        `<a href="${profileUrl}">`,
        `  <picture>`,
        `    <source media="(prefers-color-scheme: dark)" srcset="${baseBadgeUrl}?theme=dark" />`,
        `    <source media="(prefers-color-scheme: light)" srcset="${baseBadgeUrl}?theme=light" />`,
        `    <img alt="${alt}" src="${baseBadgeUrl}?theme=dark" />`,
        `  </picture>`,
        `</a>`,
      ].join('\n');
    }
    return `[![${alt}](${baseBadgeUrl}?theme=${mode})](${profileUrl})`;
  };

  const snippet = getSnippet(snippetMode);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <Card className="overflow-hidden border-zinc-200 bg-white/95 p-6 dark:border-white/10 dark:bg-zinc-950/90">
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
            <Code2 className="h-3.5 w-3.5" />
            GITHUB README KIT // SVG LIVE
          </div>
          <h2 className="mt-1.5 text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Pasang Identitas {memberCode} di GitHub README
          </h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            SVG dirender langsung dari database komunitas dan otomatis klik menuju halaman profil ini.
          </p>
        </div>

        <div className="inline-flex shrink-0 items-center rounded-full border border-zinc-200 bg-zinc-100 p-1 dark:border-white/10 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setPreviewTheme('dark')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] transition-colors ${
              previewTheme === 'dark'
                ? 'bg-zinc-950 text-emerald-400 shadow-sm'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            <Moon className="h-3 w-3" />
            Dark
          </button>
          <button
            type="button"
            onClick={() => setPreviewTheme('light')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] transition-colors ${
              previewTheme === 'light'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            <Sun className="h-3 w-3" />
            Light
          </button>
        </div>
      </div>

      {/* Variant Selector Tabs */}
      <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {(Object.keys(VARIANT_META) as VariantKey[]).map((key) => {
          const active = variant === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setVariant(key)}
              className={`rounded-xl border p-3.5 text-left transition-all ${
                active
                  ? 'border-emerald-500/60 bg-emerald-500/10'
                  : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-300 dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-white/20'
              }`}
            >
              <p className="font-mono text-xs font-bold text-zinc-950 dark:text-zinc-100">
                {VARIANT_META[key].title}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                {VARIANT_META[key].subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Live Preview Canvas */}
      <div
        className={`mt-5 flex min-h-[168px] items-center justify-center rounded-xl border p-6 transition-colors ${
          previewTheme === 'dark'
            ? 'border-white/10 bg-[#0d1117]'
            : 'border-zinc-200 bg-[#ffffff]'
        }`}
      >
        <img
          src={previewSrc}
          alt={`Preview ${VARIANT_META[variant].title} (${previewTheme})`}
          className="max-w-full drop-shadow-sm"
        />
      </div>

      {/* Snippet Mode + Code Block */}
      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100/80 p-1 dark:border-white/10 dark:bg-zinc-900">
            {(
              [
                { id: 'auto', label: 'Auto GitHub Theme' },
                { id: 'dark', label: 'Markdown Dark' },
                { id: 'light', label: 'Markdown Light' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSnippetMode(opt.id)}
                className={`rounded-md px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                  snippetMode === opt.id
                    ? 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-emerald-300'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => handleCopy(snippet, variant + snippetMode)}
            className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-4 py-1.5 font-mono text-[11px] font-bold uppercase text-zinc-50 transition-colors hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
          >
            {copiedKey === variant + snippetMode ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Tersalin!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Snippet
              </>
            )}
          </button>
        </div>

        <pre className="mt-3 overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-950 p-4 font-mono text-[11px] leading-relaxed text-emerald-300 dark:border-white/10 dark:bg-black/70">
          <code>{snippet}</code>
        </pre>

        <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
          <Sparkles className="h-3 w-3 text-emerald-500" />
          Mode <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">Auto GitHub Theme</span> otomatis menyesuaikan tampilan Dark/Light pengguna yang membuka profil GitHub-mu.
        </p>
      </div>
    </Card>
  );
}
