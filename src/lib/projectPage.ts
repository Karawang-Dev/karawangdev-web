export type ProjectPagePreset = 'cli' | 'app' | 'docs';
export type ProjectPageAccent = 'emerald' | 'amber' | 'sky' | 'violet' | 'rose';

export interface ProjectPageHighlight {
  title: string;
  description: string;
}

export interface ProjectPageAccentMeta {
  id: ProjectPageAccent;
  label: string;
  swatchClass: string;
  badgeClass: string;
  buttonClass: string;
  borderClass: string;
  glowClass: string;
  textClass: string;
}

export const PROJECT_PAGE_PRESETS: ReadonlyArray<{
  id: ProjectPagePreset;
  label: string;
  description: string;
}> = [
  {
    id: 'cli',
    label: 'CLI / Terminal',
    description: 'Hero + kotak copy install command + terminal preview gelap.',
  },
  {
    id: 'app',
    label: 'App / Product',
    description: 'Hero produk + screenshot/demo preview + tombol download/live.',
  },
  {
    id: 'docs',
    label: 'Minimal / Docs',
    description: 'Tipografi fokus dokumentasi, quick-start, & library API.',
  },
];

export const PROJECT_PAGE_ACCENTS: readonly ProjectPageAccentMeta[] = [
  {
    id: 'emerald',
    label: 'Emerald',
    swatchClass: 'bg-emerald-500',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    buttonClass: 'bg-emerald-600 text-white hover:bg-emerald-500 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300',
    borderClass: 'border-emerald-500/35 dark:border-emerald-400/35',
    glowClass: 'from-emerald-500/15 via-transparent to-transparent',
    textClass: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'amber',
    label: 'Amber',
    swatchClass: 'bg-amber-500',
    badgeClass: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    buttonClass: 'bg-amber-500 text-zinc-950 hover:bg-amber-400 dark:bg-amber-400 dark:text-zinc-950 dark:hover:bg-amber-300',
    borderClass: 'border-amber-500/35 dark:border-amber-400/35',
    glowClass: 'from-amber-500/15 via-transparent to-transparent',
    textClass: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'sky',
    label: 'Sky',
    swatchClass: 'bg-sky-500',
    badgeClass: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    buttonClass: 'bg-sky-600 text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-zinc-950 dark:hover:bg-sky-300',
    borderClass: 'border-sky-500/35 dark:border-sky-400/35',
    glowClass: 'from-sky-500/15 via-transparent to-transparent',
    textClass: 'text-sky-600 dark:text-sky-400',
  },
  {
    id: 'violet',
    label: 'Violet',
    swatchClass: 'bg-violet-500',
    badgeClass: 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300',
    buttonClass: 'bg-violet-600 text-white hover:bg-violet-500 dark:bg-violet-400 dark:text-zinc-950 dark:hover:bg-violet-300',
    borderClass: 'border-violet-500/35 dark:border-violet-400/35',
    glowClass: 'from-violet-500/15 via-transparent to-transparent',
    textClass: 'text-violet-600 dark:text-violet-400',
  },
  {
    id: 'rose',
    label: 'Rose',
    swatchClass: 'bg-rose-500',
    badgeClass: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300',
    buttonClass: 'bg-rose-600 text-white hover:bg-rose-500 dark:bg-rose-400 dark:text-zinc-950 dark:hover:bg-rose-300',
    borderClass: 'border-rose-500/35 dark:border-rose-400/35',
    glowClass: 'from-rose-500/15 via-transparent to-transparent',
    textClass: 'text-rose-600 dark:text-rose-400',
  },
];

const RESERVED_SLUGS = new Set([
  'admin',
  'api',
  'auth',
  'events',
  'go',
  'join',
  'karawangdev',
  'leaderboard',
  'llms',
  'manifesto',
  'milestones',
  'new',
  'onboarding',
  'openapi',
  'p',
  'profile',
  'showcase',
  'sitemap',
  'tree',
  'u',
  'www',
]);

export function normalizeProjectPagePreset(raw: unknown): ProjectPagePreset {
  if (raw === 'app' || raw === 'docs' || raw === 'cli') return raw;
  return 'cli';
}

export function normalizeProjectPageAccent(raw: unknown): ProjectPageAccent {
  if (raw === 'emerald' || raw === 'amber' || raw === 'sky' || raw === 'violet' || raw === 'rose') {
    return raw;
  }
  return 'emerald';
}

export function getProjectPageAccentMeta(raw: unknown): ProjectPageAccentMeta {
  const accent = normalizeProjectPageAccent(raw);
  return PROJECT_PAGE_ACCENTS.find((item) => item.id === accent) ?? PROJECT_PAGE_ACCENTS[0];
}

export function suggestProjectPageSlug(projectName: string): string {
  const base = projectName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  if (!base || base.length < 2 || RESERVED_SLUGS.has(base)) {
    return `${base || 'project'}-app`;
  }
  return base;
}

export function validateProjectPageSlug(
  raw: unknown
): { ok: true; slug: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Slug halaman wajib diisi.' };
  }
  const slug = raw.trim().toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/.test(slug) || slug.length < 2 || slug.includes('--')) {
    return {
      ok: false,
      error: 'Slug hanya boleh huruf kecil, angka, dan tanda hubung tunggal (2–48 karakter, mis. run-cli).',
    };
  }
  if (RESERVED_SLUGS.has(slug)) {
    return { ok: false, error: `Slug "${slug}" dicadangkan oleh sistem.` };
  }
  return { ok: true, slug };
}

export function parseHighlightsJson(raw: string | null | undefined): ProjectPageHighlight[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .slice(0, 4)
      .map((item) => ({
        title: typeof item?.title === 'string' ? item.title.trim().slice(0, 80) : '',
        description: typeof item?.description === 'string' ? item.description.trim().slice(0, 220) : '',
      }))
      .filter((item) => item.title.length > 0);
  } catch {
    return [];
  }
}

export function serializeHighlights(items: unknown): string | null {
  if (!Array.isArray(items)) return null;
  const cleaned = items
    .slice(0, 4)
    .map((item) => ({
      title: typeof item?.title === 'string' ? item.title.trim().slice(0, 80) : '',
      description: typeof item?.description === 'string' ? item.description.trim().slice(0, 220) : '',
    }))
    .filter((item) => item.title.length > 0);
  return cleaned.length > 0 ? JSON.stringify(cleaned) : null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractHtmlAttr(attrs: string, attrName: string): string | null {
  const regex = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const match = attrs.match(regex);
  if (!match) return null;
  return (match[1] ?? match[2] ?? match[3] ?? '').trim();
}

function isBadgeImageUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes('img.shields.io') ||
    lower.includes('badgen.net') ||
    lower.includes('badge.fury.io') ||
    lower.includes('/badge/')
  );
}

function slugifyHeading(rawHeading: string): string {
  return rawHeading
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/ /g, '-')
    .replace(/^-+|-+$/g, '');
}

function sanitizeHref(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function renderInlineMarkdown(rawLine: string): string {
  const codeTokens: string[] = [];
  let working = rawLine.replace(/`([^`\n]+)`/g, (_m, code) => {
    const idx = codeTokens.length;
    codeTokens.push(
      `<code class="rounded bg-zinc-200/75 px-1.5 py-0.5 font-mono text-[0.85em] text-zinc-900 dark:bg-white/10 dark:text-emerald-300">${escapeHtml(code)}</code>`
    );
    return `\u0000CODE${idx}\u0000`;
  });

  // Normalize safe inline HTML tags (<a href><img src></a>, <img>, <a>, <strong>, <em>, <br>) outside backticks
  working = working
    .replace(/<a\b([^>]*)>\s*<img\b([^>]*)>\s*<\/a>/gi, (_m, aAttrs, imgAttrs) => {
      const href = extractHtmlAttr(aAttrs, 'href') || '';
      const src = extractHtmlAttr(imgAttrs, 'src') || '';
      const alt = extractHtmlAttr(imgAttrs, 'alt') || '';
      return href && src ? `[![${alt}](${src})](${href})` : alt;
    })
    .replace(/<img\b([^>]*)>/gi, (_m, imgAttrs) => {
      const src = extractHtmlAttr(imgAttrs, 'src') || '';
      const alt = extractHtmlAttr(imgAttrs, 'alt') || '';
      return src ? `![${alt}](${src})` : alt;
    })
    .replace(/<a\b([^>]*)>([^<]+)<\/a>/gi, (_m, aAttrs, label) => {
      const href = extractHtmlAttr(aAttrs, 'href') || '';
      return href ? `[${label.trim()}](${href})` : label.trim();
    })
    .replace(/<(?:strong|b)\b[^>]*>([^<]+)<\/(?:strong|b)>/gi, '**$1**')
    .replace(/<(?:em|i)\b[^>]*>([^<]+)<\/(?:em|i)>/gi, '*$1*')
    .replace(/<kbd\b[^>]*>([^<]+)<\/kbd>/gi, '`$1`')
    .replace(/<br\s*\/?>/gi, ' ');

  // Re-capture any newly created inline `code` (e.g. from <kbd>)
  working = working.replace(/`([^`\n]+)`/g, (_m, code) => {
    const idx = codeTokens.length;
    codeTokens.push(
      `<code class="rounded bg-zinc-200/75 px-1.5 py-0.5 font-mono text-[0.85em] text-zinc-900 dark:bg-white/10 dark:text-emerald-300">${escapeHtml(code)}</code>`
    );
    return `\u0000CODE${idx}\u0000`;
  });

  const linkTokens: string[] = [];
  // Linked badge image: [![alt](img)](href)
  working = working.replace(/\[!\[([^\]]*)\]\(([^)\s]+)\)\]\(([^)\s]+)\)/g, (_m, alt, imgSrc, href) => {
    const safeImg = sanitizeHref(imgSrc);
    const safeHref = sanitizeHref(href);
    if (!safeImg || !safeHref) return escapeHtml(alt || '');
    const idx = linkTokens.length;
    const isBadge = isBadgeImageUrl(safeImg);
    const imgClass = isBadge
      ? 'my-0.5 inline-block max-h-7 rounded align-middle'
      : 'my-3 block max-w-full rounded-xl border border-zinc-200 shadow-sm dark:border-white/10';
    const isExternal = !safeHref.startsWith('#');
    const rel = isExternal ? ' target="_blank" rel="noopener noreferrer ugc"' : '';
    linkTokens.push(
      `<a href="${escapeHtml(safeHref)}"${rel} class="inline-block align-middle"><img src="${escapeHtml(safeImg)}" alt="${escapeHtml(alt)}" loading="lazy" class="${imgClass}" /></a>`
    );
    return `\u0000LINK${idx}\u0000`;
  });

  // Inline image: ![alt](src)
  working = working.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_m, alt, imgSrc) => {
    const safeImg = sanitizeHref(imgSrc);
    if (!safeImg) return escapeHtml(alt || '');
    const idx = linkTokens.length;
    const isBadge = isBadgeImageUrl(safeImg);
    const imgClass = isBadge
      ? 'my-0.5 inline-block max-h-7 rounded align-middle'
      : 'my-4 block max-w-full rounded-xl border border-zinc-200 shadow-sm dark:border-white/10';
    linkTokens.push(
      `<img src="${escapeHtml(safeImg)}" alt="${escapeHtml(alt)}" loading="lazy" class="${imgClass}" />`
    );
    return `\u0000LINK${idx}\u0000`;
  });

  // Links: [label](url)
  working = working.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, href) => {
    const safeHref = sanitizeHref(href);
    if (!safeHref) return escapeHtml(label);
    const idx = linkTokens.length;
    const isExternal = !safeHref.startsWith('#');
    const rel = isExternal ? ' target="_blank" rel="noopener noreferrer ugc"' : '';
    linkTokens.push(
      `<a href="${escapeHtml(safeHref)}"${rel} class="font-medium text-emerald-600 underline decoration-emerald-500/40 underline-offset-2 hover:text-emerald-500 dark:text-emerald-400">${escapeHtml(label)}</a>`
    );
    return `\u0000LINK${idx}\u0000`;
  });

  let escaped = escapeHtml(working);
  escaped = escaped
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-zinc-950 dark:text-zinc-50">$1</strong>')
    .replace(/__([^_]+)__/g, '<strong class="font-semibold text-zinc-950 dark:text-zinc-50">$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
    .replace(/~~([^~]+)~~/g, '<del class="opacity-70">$1</del>');

  escaped = escaped.replace(/\u0000LINK(\d+)\u0000/g, (_m, idx) => linkTokens[Number(idx)] ?? '');
  escaped = escaped.replace(/\u0000CODE(\d+)\u0000/g, (_m, idx) => codeTokens[Number(idx)] ?? '');
  return escaped;
}

/**
 * Renders sanitized Markdown (raw HTML stripped/escaped, only http/https links & images allowed).
 * Mermaid fenced blocks render into `.kd-mermaid-wrap` cards for client-side diagram rendering.
 */
export function renderSafeMarkdown(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  const usedHeadingIds = new Map<string, number>();
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block (or mermaid diagram)
    const fenceMatch = line.match(/^```([a-zA-Z0-9_+-]*)\s*$/);
    if (fenceMatch) {
      const lang = (fenceMatch[1] || 'text').trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      const rawCode = codeLines.join('\n');

      if (lang.toLowerCase() === 'mermaid') {
        out.push(
          `<div class="kd-mermaid-wrap my-6 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50/80 dark:border-white/10 dark:bg-zinc-900/70">` +
            `<div class="flex items-center justify-between border-b border-zinc-200/80 bg-zinc-100/80 px-3.5 py-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-400">` +
            `<span>diagram // mermaid</span>` +
            `<div class="flex items-center gap-1.5">` +
            `<button type="button" data-toggle-mermaid-src class="rounded border border-zinc-300 px-2 py-0.5 text-[10px] text-zinc-600 transition-colors hover:border-emerald-500/50 hover:text-emerald-600 dark:border-white/10 dark:text-zinc-300 dark:hover:border-emerald-400/50 dark:hover:text-emerald-300">Kode</button>` +
            `<button type="button" data-copy-mermaid class="rounded border border-zinc-300 px-2 py-0.5 text-[10px] text-zinc-600 transition-colors hover:border-emerald-500/50 hover:text-emerald-600 dark:border-white/10 dark:text-zinc-300 dark:hover:border-emerald-400/50 dark:hover:text-emerald-300">Copy</button>` +
            `</div>` +
            `</div>` +
            `<div class="kd-mermaid-stage overflow-x-auto p-4 sm:p-6">` +
            `<div class="kd-mermaid-status py-6 text-center font-mono text-xs text-zinc-400">Merender diagram Mermaid...</div>` +
            `</div>` +
            `<pre class="kd-mermaid-source hidden overflow-x-auto border-t border-zinc-200/80 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-200 dark:border-white/10"><code>${escapeHtml(rawCode)}</code></pre>` +
            `</div>`
        );
        continue;
      }

      out.push(
        `<div class="kd-code-wrap group relative my-4 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-950 text-zinc-100 dark:border-white/10">` +
          `<div class="flex items-center justify-between border-b border-white/10 bg-zinc-900/90 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">` +
          `<span>${escapeHtml(lang)}</span>` +
          `<button type="button" data-copy-code class="rounded border border-white/10 px-2 py-0.5 text-[10px] text-zinc-300 transition-colors hover:border-emerald-400/50 hover:text-emerald-300">Copy</button>` +
          `</div>` +
          `<pre class="overflow-x-auto p-4 font-mono text-xs leading-relaxed"><code>${escapeHtml(rawCode)}</code></pre>` +
          `</div>`
      );
      continue;
    }

    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      out.push('<hr class="my-6 border-zinc-200 dark:border-white/10" />');
      i += 1;
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawHeading = headingMatch[2].trim();
      const content = renderInlineMarkdown(rawHeading);
      const baseSlug = slugifyHeading(rawHeading);
      let idAttr = '';
      if (baseSlug) {
        const seen = usedHeadingIds.get(baseSlug) ?? 0;
        usedHeadingIds.set(baseSlug, seen + 1);
        const uniqueSlug = seen === 0 ? baseSlug : `${baseSlug}-${seen}`;
        idAttr = ` id="${escapeHtml(uniqueSlug)}"`;
      }
      const cls =
        level === 1
          ? 'mt-7 mb-3 scroll-mt-24 text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50'
          : level === 2
            ? 'mt-7 mb-2.5 scroll-mt-24 border-b border-zinc-200 pb-1.5 text-lg font-bold tracking-tight text-zinc-950 dark:border-white/10 dark:text-zinc-50'
            : level === 3
              ? 'mt-5 mb-2 scroll-mt-24 text-base font-bold text-zinc-900 dark:text-zinc-100'
              : 'mt-4 mb-1.5 scroll-mt-24 font-mono text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300';
      out.push(`<h${level}${idAttr} class="${cls}">${content}</h${level}>`);
      i += 1;
      continue;
    }

    // Blockquote
    if (line.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i += 1;
      }
      out.push(
        `<blockquote class="my-4 border-l-2 border-emerald-500/60 bg-emerald-500/[0.04] py-2 pl-4 pr-3 text-sm italic text-zinc-700 dark:text-zinc-300">${quoteLines
          .map((q) => renderInlineMarkdown(q))
          .join('<br />')}</blockquote>`
      );
      continue;
    }

    // Markdown table
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/.test(lines[i + 1])
    ) {
      const splitRow = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = splitRow(line);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        bodyRows.push(splitRow(lines[i]));
        i += 1;
      }
      out.push(
        `<div class="my-4 overflow-x-auto rounded-xl border border-zinc-200 dark:border-white/10">` +
          `<table class="w-full text-left text-xs">` +
          `<thead class="border-b border-zinc-200 bg-zinc-100/80 font-mono text-[11px] uppercase text-zinc-700 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300"><tr>` +
          headers.map((h) => `<th class="px-3.5 py-2.5">${renderInlineMarkdown(h)}</th>`).join('') +
          `</tr></thead><tbody class="divide-y divide-zinc-200 dark:divide-white/5">` +
          bodyRows
            .map(
              (cells) =>
                `<tr>${cells
                  .map((c) => `<td class="px-3.5 py-2 text-zinc-700 dark:text-zinc-300">${renderInlineMarkdown(c)}</td>`)
                  .join('')}</tr>`
            )
            .join('') +
          `</tbody></table></div>`
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ''));
        i += 1;
      }
      out.push(
        `<ul class="my-3 list-disc space-y-1.5 pl-5 text-sm text-zinc-700 dark:text-zinc-300">${items
          .map((item) => `<li>${renderInlineMarkdown(item)}</li>`)
          .join('')}</ul>`
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i += 1;
      }
      out.push(
        `<ol class="my-3 list-decimal space-y-1.5 pl-5 text-sm text-zinc-700 dark:text-zinc-300">${items
          .map((item) => `<li>${renderInlineMarkdown(item)}</li>`)
          .join('')}</ol>`
      );
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^```/.test(lines[i]) &&
      !/^#{1,4}\s+/.test(lines[i]) &&
      !/^>/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    out.push(
      `<p class="my-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">${renderInlineMarkdown(
        paraLines.join(' ')
      )}</p>`
    );
  }

  return out.join('\n');
}

export function parseGitHubOwnerRepo(repoUrl: string): { owner: string; repo: string } | null {
  try {
    const parsed = new URL(repoUrl.trim());
    const host = parsed.hostname.toLowerCase();
    if (host !== 'github.com' && host !== 'www.github.com') return null;
    const parts = parsed.pathname.replace(/^\/+|\/+$/g, '').replace(/\.git$/, '').split('/');
    if (parts.length < 2 || !parts[0] || !parts[1]) return null;
    return { owner: parts[0], repo: parts[1] };
  } catch {
    return null;
  }
}

function resolveGithubAssetUrl(
  rawUrl: string,
  owner: string,
  repo: string,
  branch: string,
  kind: 'image' | 'link'
): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('#') ||
    /^(?:https?:\/\/|mailto:|data:)/i.test(trimmed)
  ) {
    return trimmed;
  }
  const cleanRel = trimmed.replace(/^\.\//, '').replace(/^\/+/, '');
  if (!cleanRel) return trimmed;
  if (kind === 'image') {
    return `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/${cleanRel}`;
  }
  return `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/blob/${encodeURIComponent(branch)}/${cleanRel}`;
}

function decodeBasicHtmlEntities(text: string): string {
  return text
    .replace(/&bull;/gi, '•')
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&hellip;/gi, '…')
    .replace(/&rarr;/gi, '→')
    .replace(/&larr;/gi, '←')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&');
}

function rewriteRelativeMarkdownUrls(md: string, owner: string, repo: string, branch: string): string {
  const rawBase = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}`;
  const blobBase = `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/blob/${encodeURIComponent(branch)}`;

  // Rewrite image URLs first (including ![alt](rel)), then non-image relative file links [label](rel)
  let updated = md.replace(
    /(!\[[^\]]*\]\()(?:\.\/)?(?!https?:\/\/|#|mailto:|data:)([^)\s]+)(\))/gi,
    (_m, p1, rel, p3) => {
      const cleanRel = rel.replace(/^\/+/, '');
      return `${p1}${rawBase}/${cleanRel}${p3}`;
    }
  );
  updated = updated.replace(
    /(?<!!)(\[[^\]]+\]\()(?:\.\/)?(?!https?:\/\/|#|mailto:|data:)([^)\s]+)(\))/gi,
    (_m, p1, rel, p3) => {
      const cleanRel = rel.replace(/^\/+/, '');
      return `${p1}${blobBase}/${cleanRel}${p3}`;
    }
  );
  return updated;
}

/**
 * Converts common GitHub README HTML wrappers (<p align="center">, <img>, <a><img></a>, <h1..4>,
 * <picture>, inline formatting) into clean Markdown BEFORE stripping remaining HTML tags, while
 * keeping fenced code blocks (such as Mermaid or shell scripts) completely untouched.
 */
function normalizeGithubReadmeToMarkdown(
  rawMd: string,
  owner: string,
  repo: string,
  branch: string
): string {
  const protectedBlocks: string[] = [];
  let working = rawMd.replace(/\r\n?/g, '\n');

  // Protect fenced code blocks (```...``` / ~~~...~~~) and inline `code`
  working = working.replace(/(^|\n)(```|~~~)[^\n]*\n[\s\S]*?\n\2[ \t]*(?=\n|$)/g, (match) => {
    const idx = protectedBlocks.length;
    protectedBlocks.push(match);
    return `\n\u0000PBLOCK${idx}\u0000`;
  });
  working = working.replace(/`[^`\n]+`/g, (match) => {
    const idx = protectedBlocks.length;
    protectedBlocks.push(match);
    return `\u0000PBLOCK${idx}\u0000`;
  });

  // Remove HTML comments & <picture>/<source> wrappers while keeping inner <img>
  working = working
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/?picture\b[^>]*>/gi, '')
    .replace(/<source\b[^>]*>/gi, '');

  // Convert linked images: <a href="..."><img src="..." alt="..." /></a>
  working = working.replace(/<a\b([^>]*)>\s*<img\b([^>]*)>\s*<\/a>/gi, (_m, aAttrs, imgAttrs) => {
    const rawHref = extractHtmlAttr(aAttrs, 'href') || '';
    const rawSrc = extractHtmlAttr(imgAttrs, 'src') || '';
    const alt = (extractHtmlAttr(imgAttrs, 'alt') || '').replace(/[\[\]]/g, '');
    if (!rawSrc) return alt;
    const src = resolveGithubAssetUrl(rawSrc, owner, repo, branch, 'image');
    if (!rawHref) return `![${alt}](${src})`;
    const href = resolveGithubAssetUrl(rawHref, owner, repo, branch, 'link');
    return `[![${alt}](${src})](${href})`;
  });

  // Convert standalone <img src="..." alt="..." />
  working = working.replace(/<img\b([^>]*)>/gi, (_m, imgAttrs) => {
    const rawSrc = extractHtmlAttr(imgAttrs, 'src') || '';
    const alt = (extractHtmlAttr(imgAttrs, 'alt') || '').replace(/[\[\]]/g, '');
    if (!rawSrc) return alt;
    const src = resolveGithubAssetUrl(rawSrc, owner, repo, branch, 'image');
    return `![${alt}](${src})`;
  });

  // Convert HTML inline formatting & anchors
  working = working
    .replace(/<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, '**$1**')
    .replace(/<(?:em|i)\b[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, '*$1*')
    .replace(/<(?:code|kbd)\b[^>]*>([\s\S]*?)<\/(?:code|kbd)>/gi, '`$1`')
    .replace(/<(?:del|s)\b[^>]*>([\s\S]*?)<\/(?:del|s)>/gi, '~~$1~~')
    .replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (_m, aAttrs, innerHtml) => {
      const rawHref = extractHtmlAttr(aAttrs, 'href') || '';
      const label = innerHtml.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      if (!rawHref) return label;
      const href = resolveGithubAssetUrl(rawHref, owner, repo, branch, 'link');
      return `[${label || href}](${href})`;
    })
    .replace(/<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, lvl, innerHtml) => {
      const text = innerHtml.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      return text ? `\n\n${'#'.repeat(Number(lvl))} ${text}\n\n` : '';
    })
    .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_m, innerHtml) => {
      const text = innerHtml.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      return text ? `\n- ${text}` : '';
    })
    .replace(/<hr\s*\/?>/gi, '\n\n---\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(?:p|div|section|header|footer|center|blockquote|ul|ol|details|summary)\b[^>]*>/gi, '\n\n')
    .replace(/<[^>]+>/g, '');

  working = decodeBasicHtmlEntities(working);
  working = rewriteRelativeMarkdownUrls(working, owner, repo, branch);
  working = working
    .split('\n')
    .map((line) => line.replace(/^[ \t]+/, (indent) => (indent.length <= 2 ? '' : indent)))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Restore protected code blocks verbatim
  working = working.replace(/\u0000PBLOCK(\d+)\u0000/g, (_m, idx) => protectedBlocks[Number(idx)] ?? '');
  return working;
}

function extractInstallCommand(md: string): string {
  const codeBlockRegex = /```(?:bash|sh|zsh|shell|console)?\n([\s\S]*?)```/gi;
  const installPattern = /^(?:brew\s+install|cargo\s+install|npm\s+(?:i|install)|pnpm\s+add|bun\s+(?:i|add)|npx\s+|pip3?\s+install|uv\s+tool\s+install|go\s+install|curl\s+)/i;
  let match: RegExpExecArray | null;
  while ((match = codeBlockRegex.exec(md)) !== null) {
    const candidateLines = match[1]
      .split('\n')
      .map((l) => l.replace(/^\$\s*/, '').trim())
      .filter((l) => l && !l.startsWith('#'));
    const found = candidateLines.find((l) => installPattern.test(l));
    if (found) return found.slice(0, 140);
  }
  return '';
}

function extractFeatureHighlights(md: string): ProjectPageHighlight[] {
  const lines = md.split('\n');
  const highlights: ProjectPageHighlight[] = [];
  for (const line of lines) {
    const bullet = line.match(/^\s*[-*]\s+(?:\*\*([^*]+)\*\*[:\-\s]+(.+)|([^:]+):\s+(.+))$/);
    if (!bullet) continue;
    const rawTitle = (bullet[1] || bullet[3] || '').replace(/[`*_~]/g, '').trim();
    const rawDesc = (bullet[2] || bullet[4] || '').replace(/[`*_~]/g, '').trim();
    if (rawTitle.length >= 2 && rawTitle.length <= 60 && rawDesc.length >= 4) {
      highlights.push({
        title: rawTitle.slice(0, 60),
        description: rawDesc.slice(0, 160),
      });
      if (highlights.length >= 4) break;
    }
  }
  return highlights;
}

export interface GithubLandingSeed {
  tagline: string;
  ctaLabel: string;
  ctaUrl: string;
  installCmd: string;
  terminalPreview: string;
  latestVersion: string;
  releaseUrl: string;
  highlights: ProjectPageHighlight[];
  readmeMarkdown: string;
}

/**
 * Fetches repository metadata, latest release, and README.md from GitHub to pre-fill a landing page.
 */
export async function fetchGithubLandingSeed(
  repoUrl: string,
  fallbackDescription: string
): Promise<GithubLandingSeed> {
  const parsed = parseGitHubOwnerRepo(repoUrl);
  if (!parsed) {
    return {
      tagline: fallbackDescription.slice(0, 160),
      ctaLabel: '',
      ctaUrl: '',
      installCmd: '',
      terminalPreview: '',
      latestVersion: '',
      releaseUrl: '',
      highlights: [],
      readmeMarkdown: '',
    };
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'KarawangDev-Web',
  };

  const [repoRes, releaseRes] = await Promise.allSettled([
    fetch(`https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`, {
      headers,
    }),
    fetch(
      `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}/releases/latest`,
      { headers }
    ),
  ]);

  let defaultBranch = 'main';
  let description = fallbackDescription;
  let homepage = '';

  if (repoRes.status === 'fulfilled' && repoRes.value.ok) {
    const repoJson = (await repoRes.value.json()) as {
      description?: string | null;
      homepage?: string | null;
      default_branch?: string | null;
    };
    if (repoJson.description) description = repoJson.description;
    if (repoJson.homepage && /^https?:\/\//i.test(repoJson.homepage)) homepage = repoJson.homepage;
    if (repoJson.default_branch) defaultBranch = repoJson.default_branch;
  }

  let latestVersion = '';
  let releaseUrl = '';
  if (releaseRes.status === 'fulfilled' && releaseRes.value.ok) {
    const relJson = (await releaseRes.value.json()) as {
      tag_name?: string | null;
      html_url?: string | null;
    };
    if (relJson.tag_name) latestVersion = relJson.tag_name.slice(0, 32);
    if (relJson.html_url) releaseUrl = relJson.html_url;
  }

  let readmeMarkdown = '';
  try {
    const readmeRes = await fetch(
      `https://raw.githubusercontent.com/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}/${encodeURIComponent(defaultBranch)}/README.md`,
      { headers: { 'User-Agent': 'KarawangDev-Web' } }
    );
    if (readmeRes.ok) {
      const rawMd = await readmeRes.text();
      readmeMarkdown = normalizeGithubReadmeToMarkdown(
        rawMd,
        parsed.owner,
        parsed.repo,
        defaultBranch
      ).slice(0, 60000);
    }
  } catch {
    readmeMarkdown = '';
  }

  const installCmd = extractInstallCommand(readmeMarkdown);
  const highlights = extractFeatureHighlights(readmeMarkdown);
  const terminalPreview = installCmd
    ? `$ ${installCmd}\n✔ Installed ${parsed.repo}${latestVersion ? ` (${latestVersion})` : ''}\n$ ${parsed.repo} --help`
    : `$ git clone ${repoUrl}\n$ cd ${parsed.repo}`;

  return {
    tagline: description.slice(0, 160),
    ctaLabel: releaseUrl ? `Download ${latestVersion || 'Release'}` : homepage ? 'Buka Live Demo' : '',
    ctaUrl: releaseUrl || homepage,
    installCmd,
    terminalPreview,
    latestVersion,
    releaseUrl,
    highlights,
    readmeMarkdown,
  };
}
