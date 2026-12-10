export type ShowcaseTopicId = 'web' | 'apps' | 'cli' | 'ai' | 'iot' | 'game' | 'other';

export interface ShowcaseTopicMeta {
  id: ShowcaseTopicId;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
}

export const SHOWCASE_TOPICS: readonly ShowcaseTopicMeta[] = [
  {
    id: 'web',
    label: 'Web & API',
    shortLabel: 'Web & API',
    description: 'Web app, SaaS, frontend, backend REST/GraphQL',
    badgeClass:
      'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:border-sky-400/35 dark:text-sky-300',
  },
  {
    id: 'apps',
    label: 'Mobile & Desktop',
    shortLabel: 'Apps',
    description: 'Aplikasi Android/iOS/Flutter, macOS/Windows/Linux',
    badgeClass:
      'border-indigo-500/35 bg-indigo-500/10 text-indigo-700 dark:border-indigo-400/35 dark:text-indigo-300',
  },
  {
    id: 'cli',
    label: 'CLI & DevTools',
    shortLabel: 'CLI & Tools',
    description: 'Terminal tool, extension IDE/agent, SDK, library',
    badgeClass:
      'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:text-emerald-300',
  },
  {
    id: 'ai',
    label: 'AI & Agents',
    shortLabel: 'AI & Agents',
    description: 'LLM app, RAG, local inference, autonomous agent',
    badgeClass:
      'border-violet-500/35 bg-violet-500/10 text-violet-700 dark:border-violet-400/35 dark:text-violet-300',
  },
  {
    id: 'iot',
    label: 'IoT & Embedded',
    shortLabel: 'IoT & Embedded',
    description: 'ESP32, firmware, automasi, protokol industri/Modbus',
    badgeClass:
      'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:border-amber-400/35 dark:text-amber-300',
  },
  {
    id: 'game',
    label: 'Game & Interactive',
    shortLabel: 'Game',
    description: 'Game 2D/3D, Godot/Unity, WebGL, creative coding',
    badgeClass:
      'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:border-rose-400/35 dark:text-rose-300',
  },
  {
    id: 'other',
    label: 'Lainnya',
    shortLabel: 'Lainnya',
    description: 'Bot, dataset, security/CTF, atau eksperimen umum',
    badgeClass:
      'border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-white/15 dark:bg-white/5 dark:text-zinc-300',
  },
] as const;

const TOPIC_MAP = new Map<ShowcaseTopicId, ShowcaseTopicMeta>(
  SHOWCASE_TOPICS.map((topic) => [topic.id, topic])
);

export function isValidShowcaseTopic(value: unknown): value is ShowcaseTopicId {
  return typeof value === 'string' && TOPIC_MAP.has(value.trim().toLowerCase() as ShowcaseTopicId);
}

export function normalizeShowcaseTopic(value: unknown): ShowcaseTopicId {
  if (typeof value !== 'string') return 'other';
  const cleaned = value.trim().toLowerCase() as ShowcaseTopicId;
  return TOPIC_MAP.has(cleaned) ? cleaned : 'other';
}

export function getShowcaseTopicMeta(value: unknown): ShowcaseTopicMeta {
  return TOPIC_MAP.get(normalizeShowcaseTopic(value)) ?? SHOWCASE_TOPICS[SHOWCASE_TOPICS.length - 1];
}

const TOPIC_MATCHERS: Array<{ topic: ShowcaseTopicId; patterns: RegExp[] }> = [
  {
    topic: 'game',
    patterns: [
      /\bgodot\b/i,
      /\bgdscript\b/i,
      /\bunity\b/i,
      /\bunreal\b/i,
      /\bgamejam\b/i,
      /\bcozy-game\b/i,
      /\bnarrative-game\b/i,
      /\bpygame\b/i,
      /\bphaser\b/i,
      /\bwebgl\b/i,
      /\bthree\.?js\b/i,
      /\bgame\b/i,
    ],
  },
  {
    topic: 'iot',
    patterns: [
      /\besp32\b/i,
      /\besp8266\b/i,
      /\barduino\b/i,
      /\bmodbus\b/i,
      /\bmqtt\b/i,
      /\biot\b/i,
      /\bfirmware\b/i,
      /\bembedded\b/i,
      /\bmicrocontroller\b/i,
      /\bhome-automation\b/i,
      /\bseeed\b/i,
      /\breterminal\b/i,
      /\bwake-on-lan\b/i,
      /\braspberry\b/i,
      /\bplc\b/i,
      /\bscada\b/i,
    ],
  },
  {
    topic: 'ai',
    patterns: [
      /\bsubagent/i,
      /\bagentic\b/i,
      /\bai-agent\b/i,
      /\bllm\b/i,
      /\bopenai\b/i,
      /\bworkers ai\b/i,
      /\brag\b/i,
      /\bchatbot\b/i,
      /\bbitnet\b/i,
      /\binference\b/i,
      /\bollama\b/i,
      /\bmachine[- ]learning\b/i,
      /\bdeep[- ]learning\b/i,
      /\bmcp\b/i,
      /\bai gateway\b/i,
      /\bkar[a]-ai\b/i,
    ],
  },
  {
    topic: 'cli',
    patterns: [
      /\bcli\b/i,
      /\bterminal\b/i,
      /\bextension\b/i,
      /\bpi-extension\b/i,
      /\bdevtools\b/i,
      /\bsdk\b/i,
      /\blinter\b/i,
      /\bsonarqube\b/i,
      /\bshell\b/i,
      /\btui\b/i,
      /\bbash\b/i,
      /\bcommand[- ]line\b/i,
    ],
  },
  {
    topic: 'apps',
    patterns: [
      /\bmacos\b/i,
      /\bswiftui\b/i,
      /\bswift\b/i,
      /\bflutter\b/i,
      /\bandroid\b/i,
      /\bios\b/i,
      /\bkotlin\b/i,
      /\bdesktop\b/i,
      /\belectron\b/i,
      /\btauri\b/i,
      /\bmobile\b/i,
      /\bnotch\b/i,
      /\bdevice[-_ ]wrapper\b/i,
      /\bworkspace for macos\b/i,
      /\bdart\b/i,
    ],
  },
  {
    topic: 'web',
    patterns: [
      /\brest api\b/i,
      /\bgraphql\b/i,
      /\bbackend\b/i,
      /\bfrontend\b/i,
      /\bweb\b/i,
      /\bastro\b/i,
      /\bnext\.?js\b/i,
      /\breact\b/i,
      /\bvue\b/i,
      /\bsvelte\b/i,
      /\btailwind\b/i,
      /\bsaas\b/i,
      /\bfastapi\b/i,
      /\bexpress\b/i,
      /\bhono\b/i,
      /\boauth\b/i,
      /\bjwt\b/i,
      /\bportal\b/i,
      /\bopen data\b/i,
      /\bhtml\b/i,
      /\bphp\b/i,
      /\blaravel\b/i,
    ],
  },
];

/**
 * Infers a best-fit showcase topic from a repository's name, description, and tech stack.
 */
export function inferShowcaseTopic(input: {
  name?: string | null;
  description?: string | null;
  techStack?: string | null;
}): ShowcaseTopicId {
  const haystack = [input.name ?? '', input.description ?? '', input.techStack ?? '']
    .join(' ')
    .replace(/[_/]+/g, ' ');

  for (const matcher of TOPIC_MATCHERS) {
    if (matcher.patterns.some((pattern) => pattern.test(haystack))) {
      return matcher.topic;
    }
  }

  return 'other';
}

export interface ShowcaseMomentum {
  label: string;
  tier: 'leader' | 'cracked' | 'hot' | 'rising' | 'active' | 'fresh';
}

export function getShowcaseMomentum(rank: number, upvotes: number): ShowcaseMomentum {
  if (rank === 1 && upvotes > 0) {
    return { label: 'LEADER', tier: 'leader' };
  }
  if (upvotes >= 12) {
    return { label: 'CRACKED', tier: 'cracked' };
  }
  if (upvotes >= 6) {
    return { label: 'HOT SHIP', tier: 'hot' };
  }
  if (upvotes >= 3) {
    return { label: 'RISING', tier: 'rising' };
  }
  if (upvotes >= 1) {
    return { label: 'ACTIVE', tier: 'active' };
  }
  return { label: 'FRESH DEPLOY', tier: 'fresh' };
}
