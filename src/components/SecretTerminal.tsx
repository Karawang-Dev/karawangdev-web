import React, { useEffect, useRef, useState } from 'react';
import { Terminal, X } from 'lucide-react';
import { formatMemberCode, getKarawangCodingShift, getMemberTier } from '../lib/member';
import { isValidShowcaseTopic, normalizeShowcaseTopic, SHOWCASE_TOPICS } from '../lib/showcase';

interface TerminalLine {
  id: number;
  kind: 'cmd' | 'out' | 'accent' | 'err';
  text: string;
  href?: string;
  linkLabel?: string;
}

interface CommunitySnapshotLite {
  stats?: {
    members?: number;
    officialProjects?: number;
    memberProjects?: number;
  };
  pulse?: {
    memberCount?: number;
    projectCount?: number;
    totalUpvotes?: number;
    publishedPagesCount?: number;
    currentShiftLabel?: string;
    topStacks?: Array<{ name: string; count: number }>;
    shifts?: Array<{ label: string; count: number; percent: number }>;
  } | null;
  showcaseProjects?: Array<{
    name: string;
    authorUsername: string | null;
    topic?: string;
    topicLabel?: string;
    repoUrl: string;
    upvotes: number;
    rank: number;
  }>;
}

interface SecretTerminalProps {
  username?: string | null;
  userId?: number | null;
}

const QUICK_COMMANDS = ['help', 'whoami', 'gacha', 'ping kiic', 'shift', 'coffee'] as const;

const PING_REPLIES: Record<string, string[]> = {
  kiic: [
    'PING kiic.karawang.id (10.107.30.1): 64 bytes icmp_seq=1 ttl=64 time=1.42 ms — jalur industri lancar.',
    'PING kiic.karawang.id (10.107.30.1): 64 bytes icmp_seq=2 ttl=64 time=2.18 ms — shift pabrik lagi ganti jam.',
  ],
  unsika: [
    'PING unsika.ac.id (10.107.31.4): 64 bytes icmp_seq=1 ttl=64 time=0.88 ms — mahasiswa lagi nge-push tugas akhir.',
  ],
  galuhmas: [
    'PING galuhmas.krw (10.107.28.9): 64 bytes icmp_seq=1 ttl=64 time=4.04 ms — terpantau banyak laptop buka VS Code di kafe.',
  ],
  cikampek: [
    'PING tol-cikampek.krw (10.107.45.2): 64 bytes icmp_seq=1 ttl=58 time=18.7 ms — agak padat arah gerbang tol.',
  ],
};

export default function SecretTerminal({ username = null, userId = null }: SecretTerminalProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [snapshot, setSnapshot] = useState<CommunitySnapshotLite | null>(null);
  const [lines, setLines] = useState<TerminalLine[]>(() => [
    {
      id: 1,
      kind: 'accent',
      text: 'KARAWANGDEV TELEMETRY SHELL v1.0 // ketik "help" untuk daftar command.',
    },
  ]);

  const nextIdRef = useRef(2);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const pushLines = (...items: Array<Omit<TerminalLine, 'id'>>) => {
    setLines((prev) => [
      ...prev.slice(-60),
      ...items.map((item) => ({ ...item, id: nextIdRef.current++ })),
    ]);
  };

  useEffect(() => {
    const openTerminal = () => setOpen(true);
    let lastBacktickAt = 0;
    let typedBuffer = '';

    const isEditableTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.isContentEditable
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (isEditableTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.key === '`') {
        const now = Date.now();
        if (now - lastBacktickAt < 450) {
          e.preventDefault();
          lastBacktickAt = 0;
          setOpen((prev) => !prev);
        } else {
          lastBacktickAt = now;
        }
        return;
      }
      if (e.key.length === 1 && /^[a-z]$/i.test(e.key)) {
        typedBuffer = (typedBuffer + e.key.toLowerCase()).slice(-4);
        if (typedBuffer === 'sudo') {
          typedBuffer = '';
          setOpen(true);
        }
      } else {
        typedBuffer = '';
      }
    };

    window.addEventListener('kd-terminal:open', openTerminal);
    window.addEventListener('keydown', onKeyDown);

    if ((window as Window & { __kdOpenTerminal?: boolean }).__kdOpenTerminal) {
      (window as Window & { __kdOpenTerminal?: boolean }).__kdOpenTerminal = false;
      setOpen(true);
    }

    return () => {
      window.removeEventListener('kd-terminal:open', openTerminal);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines, open]);

  const loadSnapshot = async (): Promise<CommunitySnapshotLite | null> => {
    if (snapshot) return snapshot;
    try {
      const res = await fetch('/api/v1/community.json');
      if (!res.ok) return null;
      const data = (await res.json()) as CommunitySnapshotLite;
      setSnapshot(data);
      return data;
    } catch {
      return null;
    }
  };

  const runCommand = async (rawCommand: string) => {
    const trimmed = rawCommand.trim();
    if (!trimmed) return;

    setHistory((prev) => [trimmed, ...prev.slice(0, 24)]);
    setHistIdx(-1);
    pushLines({ kind: 'cmd', text: `$ ${trimmed}` });

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    if (cmd === 'clear' || cmd === 'cls') {
      setLines([]);
      return;
    }

    if (cmd === 'exit' || cmd === 'quit') {
      setOpen(false);
      return;
    }

    if (cmd === 'help' || cmd === '?') {
      pushLines(
        { kind: 'out', text: 'Perintah tersedia:' },
        { kind: 'out', text: '  whoami              — cek status Developer Pass & shift WIB' },
        { kind: 'out', text: '  pulse               — lihat statistik ekosistem KarawangDev' },
        { kind: 'out', text: '  gacha               — acak 1 project showcase komunitas' },
        { kind: 'out', text: '  showcase [--cat x]  — buka /showcase (web, apps, cli, ai, iot, game)' },
        { kind: 'out', text: '  ping <lokasi>       — cek latensi kiic | unsika | galuhmas | cikampek' },
        { kind: 'out', text: '  shift               — info shift ngoding WIB saat ini' },
        { kind: 'out', text: '  coffee              — cek level kafein developer Karawang' },
        { kind: 'out', text: '  curl /hello         — coba "curl -sL https://karawangdev.com/hello"' },
        { kind: 'out', text: '  clear / exit        — bersihkan layar atau tutup shell' }
      );
      return;
    }

    if (cmd === 'pulse' || cmd === 'stats') {
      const data = await loadSnapshot();
      const pulse = data?.pulse;
      if (!pulse) {
        pushLines({ kind: 'err', text: 'Gagal mengambil pulse komunitas dari /api/v1/community.json.' });
        return;
      }
      const stackStr = (pulse.topStacks ?? []).map((s) => `${s.name} (${s.count})`).join(', ');
      const shiftStr = (pulse.shifts ?? []).map((s) => `${s.label} ${s.percent}%`).join(' | ');
      pushLines(
        { kind: 'accent', text: 'KARAWANGDEV // LIVE PULSE' },
        {
          kind: 'out',
          text: `Members: ${pulse.memberCount ?? 0} | Repos: ${pulse.projectCount ?? 0} | Upvotes: ${pulse.totalUpvotes ?? 0} | /p/ Pages: ${pulse.publishedPagesCount ?? 0}`,
        },
        ...(stackStr ? [{ kind: 'out' as const, text: `Top Stack: ${stackStr}` }] : []),
        ...(shiftStr ? [{ kind: 'out' as const, text: `Vibe Builder: ${shiftStr}` }] : [])
      );
      return;
    }

    if (cmd === 'whoami') {
      const shift = getKarawangCodingShift();
      if (username && userId) {
        const code = formatMemberCode(userId);
        const tier = getMemberTier(userId);
        pushLines(
          { kind: 'accent', text: `${code} · @${username} (${tier.label})` },
          { kind: 'out', text: `Active status: ${shift.code}` },
          {
            kind: 'out',
            text: 'Buka Developer Pass:',
            href: `/u/${encodeURIComponent(username)}`,
            linkLabel: `/u/${username} ↗`,
          }
        );
      } else {
        pushLines(
          { kind: 'out', text: 'guest@karawangdev (belum login GitHub)' },
          { kind: 'out', text: `Active status: ${shift.code}` },
          { kind: 'out', text: 'Login GitHub:', href: '/api/auth/login', linkLabel: 'Login sekarang ↗' }
        );
      }
      return;
    }

    if (cmd === 'shift') {
      const shift = getKarawangCodingShift();
      pushLines(
        { kind: 'accent', text: `${shift.code} (jam ${String(shift.hourWib).padStart(2, '0')}:xx WIB)` },
        { kind: 'out', text: 'Jadwal lokal: Shift 1 (06-14) · Shift 2 (15-21) · Shift 3 Kalong (22-05).' }
      );
      return;
    }

    if (cmd === 'coffee' || cmd === 'kopi') {
      const shift = getKarawangCodingShift();
      pushLines(
        { kind: 'accent', text: '☕ CAFFEINE TELEMETRY // KARAWANG' },
        {
          kind: 'out',
          text:
            shift.hourWib >= 22 || shift.hourWib < 5
              ? 'Level kritis! Direkomendasikan es kopi susu + commit pesan jelas.'
              : 'Status aman. Siap ship fitur baru tanpa typo di prod.',
        }
      );
      return;
    }

    if (cmd === 'sudo') {
      pushLines({
        kind: 'err',
        text: `sudo: ${username || 'guest'} is not in the sudoers file. Insiden ini dilaporkan ke RT/RW Karawang.`,
      });
      return;
    }

    if (cmd === 'ping') {
      const target = (args[0] || 'kiic').toLowerCase();
      const replies = PING_REPLIES[target];
      if (replies) {
        pushLines(...replies.map((text) => ({ kind: 'out' as const, text })));
      } else {
        pushLines({
          kind: 'out',
          text: `PING ${target}.karawang.dev: 64 bytes icmp_seq=1 ttl=64 time=3.14 ms — terhubung ke jaringan lokal.`,
        });
      }
      return;
    }

    if (cmd === 'showcase') {
      const catFlagIdx = args.findIndex((a) => a === '--cat' || a === '-c');
      const rawCat = catFlagIdx >= 0 ? args[catFlagIdx + 1] : args[0];
      if (rawCat && isValidShowcaseTopic(rawCat)) {
        const cat = normalizeShowcaseTopic(rawCat);
        pushLines({ kind: 'accent', text: `Mengarahkan ke /showcase?cat=${cat}...` });
        window.location.href = `/showcase?cat=${encodeURIComponent(cat)}`;
        return;
      }
      if (rawCat) {
        pushLines({
          kind: 'err',
          text: `Kategori "${rawCat}" tidak dikenal. Pilihan: ${SHOWCASE_TOPICS.map((t) => t.id).join(', ')}`,
        });
        return;
      }
      pushLines({ kind: 'accent', text: 'Mengarahkan ke /showcase...' });
      window.location.href = '/showcase';
      return;
    }

    if (cmd === 'gacha') {
      pushLines({ kind: 'out', text: 'Memutar radar showcase KarawangDev...' });
      const data = await loadSnapshot();
      const pool = data?.showcaseProjects ?? [];
      if (pool.length === 0) {
        pushLines({ kind: 'err', text: 'Gagal memuat daftar project showcase.' });
        return;
      }
      const pick = pool[Math.floor(Math.random() * pool.length)];
      pushLines(
        {
          kind: 'accent',
          text: `🎲 TERPILIH: ${pick.name} [#${String(pick.rank).padStart(2, '0')} · ${pick.topicLabel || pick.topic || 'Showcase'}]`,
        },
        {
          kind: 'out',
          text: `Builder: @${pick.authorUsername || 'member'} · ${pick.upvotes} upvote`,
          href: pick.repoUrl,
          linkLabel: 'Buka Repo GitHub ↗',
        },
        {
          kind: 'out',
          text: 'Lihat di board:',
          href: `/showcase?cat=${encodeURIComponent(pick.topic || 'other')}`,
          linkLabel: 'Filter di Showcase ↗',
        }
      );
      return;
    }

    pushLines({
      kind: 'err',
      text: `zsh: command not found: ${cmd}. Ketik "help" untuk daftar command.`,
    });
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="KarawangDev Secret Terminal"
      className="fixed inset-0 z-[95] flex items-start justify-center bg-black/65 px-4 pt-20 backdrop-blur-sm sm:pt-28"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-emerald-500/40 bg-zinc-950 text-zinc-100 shadow-2xl shadow-emerald-950/50">
        {/* Titlebar */}
        <div className="flex items-center justify-between border-b border-white/10 bg-zinc-900/90 px-4 py-2.5">
          <div className="flex items-center gap-2 font-mono text-[11px] text-emerald-400">
            <Terminal className="h-3.5 w-3.5" />
            <span className="font-bold tracking-wider uppercase">krw-dev // telemetry shell</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden rounded border border-white/10 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 sm:inline">
              ESC tutup
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup terminal"
              className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Output */}
        <div
          ref={scrollRef}
          className="max-h-72 min-h-[12rem] space-y-1.5 overflow-y-auto px-4 py-3 font-mono text-xs leading-relaxed"
        >
          {lines.map((line) => (
            <div
              key={line.id}
              className={
                line.kind === 'cmd'
                  ? 'text-zinc-400'
                  : line.kind === 'accent'
                    ? 'font-semibold text-emerald-400'
                    : line.kind === 'err'
                      ? 'text-rose-400'
                      : 'text-zinc-200'
              }
            >
              <span>{line.text}</span>
              {line.href && (
                <>
                  {' '}
                  <a
                    href={line.href}
                    target={line.href.startsWith('http') ? '_blank' : undefined}
                    rel={line.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="font-bold text-amber-300 underline hover:text-amber-200"
                  >
                    {line.linkLabel || line.href}
                  </a>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Quick Tap Chips */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-white/10 bg-zinc-900/50 px-4 py-2">
          <span className="font-mono text-[10px] text-zinc-500">Quick:</span>
          {QUICK_COMMANDS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void runCommand(q)}
              className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-zinc-300 transition-colors hover:border-emerald-400/50 hover:text-emerald-300"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Prompt */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = input;
            setInput('');
            void runCommand(val);
          }}
          className="flex items-center gap-2 border-t border-white/10 bg-black/60 px-4 py-2.5 font-mono text-xs"
        >
          <span className="font-bold text-emerald-400">{username || 'guest'}@krw:~$</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp' && history.length > 0) {
                e.preventDefault();
                const nextIdx = Math.min(history.length - 1, histIdx + 1);
                setHistIdx(nextIdx);
                setInput(history[nextIdx]);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (histIdx <= 0) {
                  setHistIdx(-1);
                  setInput('');
                } else {
                  const nextIdx = histIdx - 1;
                  setHistIdx(nextIdx);
                  setInput(history[nextIdx]);
                }
              }
            }}
            placeholder="Ketik command (mis. gacha, ping kiic, help)..."
            className="min-w-0 flex-1 bg-transparent text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
        </form>
      </div>
    </div>
  );
}
