const site = (import.meta.env.PUBLIC_SITE_URL ?? import.meta.env.SITE ?? 'http://localhost').replace(/\/$/, '');
const base = (import.meta.env.BASE_URL ?? '/').replace(/\/$/, '');

export const GET = (): Response =>
  new Response(`User-agent: *\nAllow: /\nSitemap: ${site}${base}/sitemap-index.xml\n`, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8'
    }
  });
