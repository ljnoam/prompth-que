import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const moduleDir = dirname(fileURLToPath(import.meta.url));
const cacheDir = resolve(moduleDir, '..', 'generated', 'external-cache');
const manifestPath = join(cacheDir, '_manifest.json');

export type ExternalFetchStatus = 'ok' | 'cached-fallback' | 'too-large' | 'missing' | 'degraded';

export interface ExternalManifestEntry {
  id: string;
  url: string;
  resolvedUrl: string;
  etag?: string;
  lastModified?: string;
  lastFetched: string;
  status: ExternalFetchStatus;
  size: number;
  httpStatus?: number;
  repo?: string;
  maintainer?: string;
}

const manifest: Record<string, ExternalManifestEntry> = (() => {
  if (!existsSync(manifestPath)) return {};
  try {
    return JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, ExternalManifestEntry>;
  } catch {
    return {};
  }
})();

const bodyCache = new Map<string, string | null>();

export const getExternalManifestEntry = (id: string): ExternalManifestEntry | undefined => manifest[id];

export const getExternalCachedBody = (id: string): string | undefined => {
  if (bodyCache.has(id)) {
    const cached = bodyCache.get(id);
    return cached === null ? undefined : cached;
  }
  const filePath = join(cacheDir, `${id}.md`);
  if (!existsSync(filePath)) {
    bodyCache.set(id, null);
    return undefined;
  }
  try {
    const body = readFileSync(filePath, 'utf8');
    bodyCache.set(id, body);
    return body;
  } catch {
    bodyCache.set(id, null);
    return undefined;
  }
};

export const transformExternalUrlForView = (url: string): string => {
  // Surfaces the canonical UI URL: prefer /-/blob/ for GitLab even if cache used /-/raw/.
  if (!url.includes('/-/raw/')) return url;
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes('gitlab')) return url;
    parsed.pathname = parsed.pathname.replace('/-/raw/', '/-/blob/');
    return parsed.toString();
  } catch {
    return url;
  }
};
