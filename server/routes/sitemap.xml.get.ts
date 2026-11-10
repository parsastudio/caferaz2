import { setHeader } from 'h3';

export default defineEventHandler((event) => {
  const config = useRuntimeConfig();
  const baseUrl = (config.public.siteUrl || 'https://caferaz.ir').replace(
    /\/+$/,
    '',
  );
  const nowIso = new Date().toISOString();

  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}</loc>
    <lastmod>${nowIso}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${baseUrl}/login</loc>
    <lastmod>${nowIso}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.3</priority>
  </url>
</urlset>`;
});
