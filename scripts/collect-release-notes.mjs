#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const COMMUNITY_API_URL =
  process.env.COMMUNITY_API_URL || 'https://karawangdev.com/api/v1/community.json';
const REPO_URL = 'https://github.com/karawangdev/karawangdev-web';

const INCLUDE_TYPES = new Set(['feat', 'fix', 'perf', 'refactor', 'ui']);
const SKIP_TYPES = new Set(['chore', 'ci', 'docs', 'style', 'test', 'build', 'revert']);

function runGit(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function commitExists(sha) {
  if (!sha || !/^[0-9a-f]{6,40}$/i.test(sha)) return false;
  try {
    runGit(['rev-parse', '--verify', `${sha}^{commit}`]);
    return true;
  } catch {
    return false;
  }
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function bumpVersion(latestVersion, hasFeat) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)/i.exec((latestVersion || '').trim());
  if (!match) return 'v2.5.0';
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);
  return hasFeat ? `v${major}.${minor + 1}.0` : `v${major}.${minor}.${patch + 1}`;
}

function formatCommit(line) {
  const tabIdx = line.indexOf('\t');
  if (tabIdx === -1) return null;
  const sha = line.slice(0, tabIdx).trim();
  const rawSubject = line.slice(tabIdx + 1).trim();
  if (!rawSubject || /^merge\b/i.test(rawSubject)) return null;

  const match = /^([a-z]+)(?:\(([^)]+)\))?!?:\s*(.+)$/i.exec(rawSubject);
  if (match) {
    const type = match[1].toLowerCase();
    const scope = match[2] ? match[2].trim() : '';
    const desc = match[3].trim();
    if (SKIP_TYPES.has(type)) return null;
    if (!INCLUDE_TYPES.has(type)) return null;

    const typeLabel =
      type === 'feat'
        ? 'Fitur'
        : type === 'fix'
          ? 'Perbaikan'
          : type === 'perf'
            ? 'Performa'
            : 'Peningkatan';
    const scopePrefix = scope ? `${scope}: ` : '';
    return {
      sha,
      type,
      scope,
      desc: capitalize(desc),
      bullet: `[${typeLabel}] ${scopePrefix}${capitalize(desc)}`,
    };
  }

  return {
    sha,
    type: 'feat',
    scope: '',
    desc: capitalize(rawSubject),
    bullet: capitalize(rawSubject),
  };
}

async function fetchLatestRelease() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(COMMUNITY_API_URL, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    const list = Array.isArray(json?.changelog) ? json.changelog : [];
    return list[0] ?? null;
  } catch {
    return null;
  }
}

async function main() {
  const outArgIndex = process.argv.indexOf('--out');
  const outFile = outArgIndex !== -1 ? process.argv[outArgIndex + 1] : null;

  const headShort = runGit(['rev-parse', '--short', 'HEAD']);
  const latest = await fetchLatestRelease();

  let baseSha = null;
  if (latest?.sourceCommit && commitExists(latest.sourceCommit)) {
    baseSha = latest.sourceCommit;
  } else if (latest?.publishedAt) {
    const iso = latest.publishedAt.includes('T')
      ? latest.publishedAt
      : `${latest.publishedAt.replace(' ', 'T')}Z`;
    const candidate = runGit(['log', '-n', '1', `--before=${iso}`, '--format=%h']);
    if (candidate && commitExists(candidate)) {
      baseSha = candidate;
    }
  }

  const logArgs = baseSha
    ? ['log', `${baseSha}..HEAD`, '--no-merges', '--format=%h%x09%s']
    : ['log', '--since=7 days ago', '--no-merges', '--format=%h%x09%s'];

  const rawLog = runGit(logArgs);
  const parsedCommits = rawLog
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map(formatCommit)
    .filter(Boolean);

  if (parsedCommits.length === 0) {
    const emptyPayload = JSON.stringify({});
    if (outFile) writeFileSync(outFile, emptyPayload);
    else console.log(emptyPayload);
    return;
  }

  const featCommits = parsedCommits.filter((c) => c.type === 'feat');
  const fixCommits = parsedCommits.filter((c) => c.type === 'fix');
  const otherCommits = parsedCommits.filter((c) => c.type !== 'feat' && c.type !== 'fix');

  const hasFeat = featCommits.length > 0;
  const nextVersion = bumpVersion(latest?.version, hasFeat);
  const category = hasFeat
    ? 'feature'
    : otherCommits.length > 0
      ? 'improvement'
      : 'fix';

  let title;
  if (parsedCommits.length === 1) {
    title = parsedCommits[0].desc.slice(0, 140);
  } else if (featCommits.length === 1) {
    title = `${featCommits[0].desc} (+${parsedCommits.length - 1} update lain)`.slice(0, 140);
  } else {
    const lead = (featCommits[0] || parsedCommits[0]).desc;
    title = `${lead} & ${parsedCommits.length - 1} Pembaruan Lainnya`.slice(0, 140);
  }

  const summaryParts = [];
  if (featCommits.length > 0) summaryParts.push(`${featCommits.length} fitur baru`);
  if (otherCommits.length > 0) summaryParts.push(`${otherCommits.length} peningkatan`);
  if (fixCommits.length > 0) summaryParts.push(`${fixCommits.length} perbaikan`);

  const summary = `Update otomatis dari ${parsedCommits.length} commit terbaru di main (${summaryParts.join(', ')}).`.slice(
    0,
    600
  );

  const highlights = parsedCommits
    .slice(0, 10)
    .map((c) => c.bullet)
    .join('\n');

  const compareUrl = baseSha
    ? `${REPO_URL}/compare/${baseSha}...${headShort}`
    : `${REPO_URL}/commits/main`;

  const payload = {
    autoRelease: {
      version: nextVersion,
      title,
      summary,
      highlights,
      category,
      cta_label: 'Lihat Perubahan di GitHub',
      cta_url: compareUrl,
      source_commit: headShort,
    },
  };

  const jsonOut = JSON.stringify(payload);
  if (outFile) writeFileSync(outFile, jsonOut);
  else console.log(jsonOut);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
