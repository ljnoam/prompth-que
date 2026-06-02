const BASE = (import.meta.env.BASE_URL ?? '/').replace(/\/$/, '');

const splitPath = (path: string): { pathname: string; suffix: string } => {
  const suffixIndex = path.search(/[?#]/);

  if (suffixIndex === -1) {
    return { pathname: path, suffix: '' };
  }

  return {
    pathname: path.slice(0, suffixIndex),
    suffix: path.slice(suffixIndex)
  };
};

/** Build an internal URL respecting PUBLIC_SITE_BASE. Always returns a path with leading slash and trailing slash. */
export const withBase = (path: string): string => {
  if (!path) return `${BASE}/`;

  const { pathname, suffix } = splitPath(path);
  const clean = pathname.replace(/^\/+/, '').replace(/\/+$/, '');
  return clean ? `${BASE}/${clean}/${suffix}` : `${BASE}/${suffix}`;
};

/** For href attributes that already start with '/' in templates - convenience wrapper. */
export const href = (path: string): string => withBase(path);

/** Build a public asset URL respecting PUBLIC_SITE_BASE without forcing a trailing slash. */
export const assetUrl = (path: string): string => {
  const clean = path.replace(/^\/+/, '');
  return clean ? `${BASE}/${clean}` : `${BASE}/`;
};

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const stripBase = (pathname: string): string => {
  if (!BASE || BASE === '/') return pathname;
  return pathname === BASE ? '/' : pathname.replace(new RegExp(`^${escapeRegExp(BASE)}(?=/|$)`), '') || '/';
};

export const BASE_PATH = BASE;
