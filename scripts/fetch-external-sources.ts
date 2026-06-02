import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const contentRoot = join(projectRoot, 'content');
const cacheDir = join(projectRoot, 'src', 'generated', 'external-cache');
const manifestPath = join(cacheDir, '_manifest.json');

const MAX_SIZE_BYTES = 1024 * 1024;
const FETCH_TIMEOUT_MS = 15_000;

type FetchStatus = 'ok' | 'cached-fallback' | 'too-large' | 'missing' | 'degraded';

interface ManifestEntry {
  id: string;
  url: string;
  resolvedUrl: string;
  etag?: string;
  lastModified?: string;
  lastFetched: string;
  status: FetchStatus;
  size: number;
  httpStatus?: number;
  repo?: string;
  maintainer?: string;
}

type Manifest = Record<string, ManifestEntry>;

const readManifest = (): Manifest => {
  if (!existsSync(manifestPath)) return {};
  try {
    return JSON.parse(readFileSync(manifestPath, 'utf8')) as Manifest;
  } catch {
    return {};
  }
};

const writeManifest = (manifest: Manifest): void => {
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
};

const transformGitlabUrl = (url: string): string => {
  // https://gitlab.com/<group>/<repo>/-/blob/<branch>/<path> → /-/raw/<branch>/<path>
  if (!url.includes('/-/blob/')) return url;
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes('gitlab')) return url;
    parsed.pathname = parsed.pathname.replace('/-/blob/', '/-/raw/');
    return parsed.toString();
  } catch {
    return url;
  }
};

const walkContent = (directory: string, accumulator: string[] = []): string[] => {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) {
      walkContent(full, accumulator);
      continue;
    }
    if (entry.isFile() && (entry.name.endsWith('.md') || entry.name.endsWith('.mdx'))) {
      accumulator.push(full);
    }
  }
  return accumulator;
};

interface ExternalCandidate {
  id: string;
  url: string;
  resolvedUrl: string;
  repo?: string;
  maintainer?: string;
}

const collectCandidates = (): ExternalCandidate[] => {
  const candidates: ExternalCandidate[] = [];
  if (!existsSync(contentRoot)) return candidates;

  for (const filePath of walkContent(contentRoot)) {
    let frontmatter: Record<string, unknown> = {};
    try {
      frontmatter = matter(readFileSync(filePath, 'utf8')).data;
    } catch {
      continue;
    }

    const source = frontmatter.source as
      | { type?: string; url?: string; fetchAtBuild?: boolean; repo?: string; maintainer?: string }
      | undefined;
    const id = frontmatter.id;

    if (typeof id !== 'string' || !source) continue;
    if (source.type !== 'external' || !source.fetchAtBuild || typeof source.url !== 'string') continue;

    candidates.push({
      id,
      url: source.url,
      resolvedUrl: transformGitlabUrl(source.url),
      repo: typeof source.repo === 'string' ? source.repo : undefined,
      maintainer: typeof source.maintainer === 'string' ? source.maintainer : undefined
    });
  }

  return candidates;
};

const fetchOne = async (candidate: ExternalCandidate, prior: ManifestEntry | undefined): Promise<ManifestEntry> => {
  const cachePath = join(cacheDir, `${candidate.id}.md`);
  const now = new Date().toISOString();
  const headers: Record<string, string> = {
    Accept: 'text/plain, text/markdown, */*',
    'User-Agent': 'prompthub-build/1.0'
  };
  if (prior?.etag) headers['If-None-Match'] = prior.etag;
  if (prior?.lastModified) headers['If-Modified-Since'] = prior.lastModified;

  const fallback = (status: FetchStatus, extra: Partial<ManifestEntry> = {}): ManifestEntry => ({
    ...(prior ?? { size: 0 }),
    id: candidate.id,
    url: candidate.url,
    resolvedUrl: candidate.resolvedUrl,
    repo: candidate.repo,
    maintainer: candidate.maintainer,
    lastFetched: now,
    status,
    size: prior?.size ?? 0,
    ...extra
  });

  try {
    const response = await fetch(candidate.resolvedUrl, { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });

    if (response.status === 304 && existsSync(cachePath)) {
      return { ...fallback('ok'), httpStatus: 304 };
    }

    if (!response.ok) {
      if (existsSync(cachePath)) {
        console.warn(`[external] ${candidate.id}: HTTP ${response.status}, using cached version.`);
        return fallback('cached-fallback', { httpStatus: response.status });
      }
      console.warn(`[external] ${candidate.id}: HTTP ${response.status}, no cache available.`);
      return fallback('missing', { httpStatus: response.status });
    }

    const body = await response.text();
    const size = Buffer.byteLength(body, 'utf8');

    if (size > MAX_SIZE_BYTES) {
      console.warn(`[external] ${candidate.id}: response ${size} bytes exceeds 1MB cap.`);
      return fallback('too-large', { size, httpStatus: response.status });
    }

    writeFileSync(cachePath, body);

    return {
      id: candidate.id,
      url: candidate.url,
      resolvedUrl: candidate.resolvedUrl,
      repo: candidate.repo,
      maintainer: candidate.maintainer,
      etag: response.headers.get('etag') ?? undefined,
      lastModified: response.headers.get('last-modified') ?? undefined,
      lastFetched: now,
      status: 'ok',
      size,
      httpStatus: response.status
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (existsSync(cachePath)) {
      console.warn(`[external] ${candidate.id}: fetch failed (${message}), using cached version.`);
      return fallback('cached-fallback');
    }
    console.warn(`[external] ${candidate.id}: fetch failed (${message}), no cache available.`);
    return fallback('missing');
  }
};

const main = async (): Promise<void> => {
  mkdirSync(cacheDir, { recursive: true });
  const manifest = readManifest();
  const candidates = collectCandidates();

  if (candidates.length === 0) {
    writeManifest(manifest);
    console.log('[external] No external sources to fetch.');
    return;
  }

  let ok = 0;
  let fallbackCount = 0;
  for (const candidate of candidates) {
    const entry = await fetchOne(candidate, manifest[candidate.id]);
    manifest[candidate.id] = entry;
    if (entry.status === 'ok') ok += 1;
    else fallbackCount += 1;
  }

  writeManifest(manifest);
  console.log(`[external] Fetched ${ok}/${candidates.length} external sources successfully (${fallbackCount} fallback).`);
};

await main();
