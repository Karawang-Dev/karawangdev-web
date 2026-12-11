import React, { useEffect, useState } from 'react';
import { Check, Code2, Copy, Moon, Sparkles, Sun, Trophy } from 'lucide-react';
import { Card } from './ui/card';

export interface ReadmeShowcaseItem {
  name: string;
  slug: string;
  rank: number;
  upvotes: number;
}

interface ReadmeKitProps {
  username: string;
  origin: string;
  memberCode: string;
  showcaseProjects?: ReadmeShowcaseItem[];
}

type VariantKey = 'card' | 'achievements' | 'tag' | 'built' | 'showcase';
type SnippetMode = 'dark' | 'light' | 'auto';
type ShowcaseBadgeStyle = 'pill' | 'card';

const VARIANT_META: Record<VariantKey, { title: string; subtitle: string }> = {
  card: {
    title: 'Developer Pass Card',
    subtitle: 'Kartu identitas lengkap untuk README profil GitHub',
  },
  achievements: {
    title: 'Achievement Badges',
    subtitle: 'Koleksi medali Bronze/Silver/Gold & role komunitas ala GitHub Trophy',
  },
  tag: {
    title: 'Serial Member Pill',
    subtitle: 'Badge ringkas 1 baris untuk status member di README',
  },
  built: {
    title: 'Built in Karawang Stamp',
    subtitle: 'Stempel kontributor lokal untuk README repository',
  },
  showcase: {
    title: 'Showcase Rank Badge',
    subtitle: 'Rank & jumlah upvote realtime dari Showcase KarawangDev',
  },
};

export default function ReadmeKit({
  username,
  origin,
  memberCode,
  showcaseProjects = [],
}: ReadmeKitProps) {
  const [variant, setVariant] = useState<VariantKey>('card');
  const [selectedSlug, setSelectedSlug] = useState<string>(showcaseProjects[0]?.slug ?? '');
  const [showcaseStyle, setShowcaseStyle] = useState<ShowcaseBadgeStyle>('pill');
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

    const onSelectProject = (e: Event) => {
      const slug = (e as CustomEvent<{ slug?: string }>).detail?.slug;
      if (slug) {
        setSelectedSlug(slug);
        setVariant('showcase');
      }
    };
    window.addEventListener('readme-kit:select-project', onSelectProject);

    return () => {
      obs.disconnect();
      window.removeEventListener('readme-kit:select-project', onSelectProject);
    };
  }, []);

  const activeProject =
    showcaseProjects.find((p) => p.slug === selectedSlug) ?? showcaseProjects[0] ?? null;

  const isShowcaseMode = variant === 'showcase';
  const targetUrl = isShowcaseMode ? `${origin}/showcase` : `${origin}/u/${username}`;
  const baseBadgeUrl = isShowcaseMode && activeProject
    ? `${origin}/api/badge/project/${encodeURIComponent(activeProject.slug)}.svg`
    : `${origin}/api/badge/${username}/${variant}.svg`;

  const variantQuery = isShowcaseMode && showcaseStyle === 'card' ? '&variant=card' : '';
  const previewSrc =
    isShowcaseMode && activeProject
      ? `/api/badge/project/${encodeURIComponent(activeProject.slug)}.svg?theme=${previewTheme}${variantQuery}`
      : `/api/badge/${username}/${variant === 'showcase' ? 'card' : variant}.svg?theme=${previewTheme}`;

  const getSnippet = (mode: SnippetMode): string => {
    const alt = isShowcaseMode && activeProject
      ? `KarawangDev Showcase Rank — ${activeProject.name}`
      : `KarawangDev ${memberCode} (@${username})`;

    if (mode === 'auto') {
      return [
        `<a href="${targetUrl}">`,
        `  <picture>`,
        `    <source media="(prefers-color-scheme: dark)" srcset="${baseBadgeUrl}?theme=dark${variantQuery}" />`,
        `    <source media="(prefers-color-scheme: light)" srcset="${baseBadgeUrl}?theme=light${variantQuery}" />`,
        `    <img alt="${alt}" src="${baseBadgeUrl}?theme=dark${variantQuery}" />`,
        `  </picture>`,
        `</a>`,
      ].join('\n');
    }
    return `[![${alt}](${baseBadgeUrl}?theme=${mode}${variantQuery})](${targetUrl})`;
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
            Pasang Identitas {memberCode} &amp; Rank Showcase di GitHub README
          </h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            SVG dirender langsung dari database komunitas dan terupdate otomatis saat rank atau profil berubah.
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

      {/* Variant Selector Grid */}
      <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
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
              <p className="flex items-center gap-1.5 font-mono text-xs font-bold text-zinc-950 dark:text-zinc-100">
                {key === 'showcase' && <Trophy className="h-3.5 w-3.5 text-amber-500" />}
                {VARIANT_META[key].title}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                {VARIANT_META[key].subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Showcase Repo Picker + Variant Switch when 'showcase' tab is active */}
      {isShowcaseMode && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50/80 p-3.5 dark:border-white/10 dark:bg-white/[0.02]">
          {showcaseProjects.length === 0 ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              <span>Belum ada project yang dikirimkan ke Showcase komunitas.</span>
              <a
                href="/showcase"
                className="font-mono text-[11px] font-bold uppercase text-emerald-600 hover:underline dark:text-emerald-400"
              >
                Submit di Showcase →
              </a>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Pilih Repo:
                </span>
                {showcaseProjects.map((proj) => {
                  const chosen = activeProject?.slug === proj.slug;
                  return (
                    <button
                      key={proj.slug}
                      type="button"
                      onClick={() => setSelectedSlug(proj.slug)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
                        chosen
                          ? 'border-emerald-500 bg-emerald-500/15 font-bold text-emerald-700 dark:text-emerald-300'
                          : 'border-zinc-300 bg-white text-zinc-700 hover:border-emerald-500/40 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-300'
                      }`}
                    >
                      <span>{proj.name}</span>
                      <span className="text-[10px] text-amber-600 dark:text-amber-400">
                        #{String(proj.rank).padStart(2, '0')} · ▲ {proj.upvotes}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-0.5 dark:border-white/10 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setShowcaseStyle('pill')}
                  className={`rounded-md px-2.5 py-1 font-mono text-[10px] uppercase ${
                    showcaseStyle === 'pill'
                      ? 'bg-zinc-950 font-bold text-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  Compact Pill
                </button>
                <button
                  type="button"
                  onClick={() => setShowcaseStyle('card')}
                  className={`rounded-md px-2.5 py-1 font-mono text-[10px] uppercase ${
                    showcaseStyle === 'card'
                      ? 'bg-zinc-950 font-bold text-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  Rank Card
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Live Preview + Copy Block (hidden only if Showcase tab active with 0 submitted repos) */}
      {(!isShowcaseMode || activeProject) && (
        <>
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
                onClick={() => handleCopy(snippet, `${variant}:${activeProject?.slug || ''}:${showcaseStyle}:${snippetMode}`)}
                className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-4 py-1.5 font-mono text-[11px] font-bold uppercase text-zinc-50 transition-colors hover:bg-emerald-600 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
              >
                {copiedKey === `${variant}:${activeProject?.slug || ''}:${showcaseStyle}:${snippetMode}` ? (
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
              Mode <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">Auto GitHub Theme</span> otomatis menyesuaikan tampilan Dark/Light pengguna yang membuka README GitHub-mu.
            </p>
          </div>
        </>
      )}
    </Card>
  );
}
