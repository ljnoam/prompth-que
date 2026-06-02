import process from 'node:process';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwind from '@astrojs/tailwind';
import { defineConfig } from 'astro/config';

// Allow the site URL and base path to be set per environment so the same
// build works on GitLab Pages project sites (https://<group>.gitlab.io/<project>/),
// on root domains, and on local previews.
//
// PUBLIC_SITE_URL  - full origin, used to build absolute URLs (sitemap, OG tags, etc.)
// PUBLIC_SITE_BASE - URL prefix the app is served from (must start with "/").
//                    Default is "/" so local dev keeps working without config.
const normalizeBase = (value) => {
  if (!value || value === '/') {
    return '/';
  }

  const trimmed = value.startsWith('/') ? value : `/${value}`;
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
};

const site = process.env.PUBLIC_SITE_URL || 'http://localhost';
const base = normalizeBase(process.env.PUBLIC_SITE_BASE);

export default defineConfig({
  site,
  base,
  integrations: [
    mdx(),
    sitemap(),
    tailwind({
      applyBaseStyles: false
    })
  ],
  output: 'static',
  trailingSlash: 'always'
});
