function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig();
  const baseUrl = escapeXml(
    (config.public.siteUrl || 'https://caferaz.ir').replace(/\/+$/, ''),
  );

  const activeSections = await getStoreSectionsFromDb(true).catch(() => []);
  const extraUrls = activeSections
    .filter((s) => s.slug !== 'espresso')
    .map(
      (s) => `  <url>
    <loc>${baseUrl}/${escapeXml(s.slug)}</loc>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`,
    )
    .join('\n');

  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
${extraUrls}
</urlset>`;
});
