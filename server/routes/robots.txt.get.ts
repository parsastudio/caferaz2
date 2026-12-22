export default defineEventHandler((event) => {
  const config = useRuntimeConfig();
  const baseUrl = (config.public.siteUrl || 'https://caferaz.ir').replace(
    /\/+$/,
    '',
  );

  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8');

  return [
    'User-Agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin-login',
    'Disallow: /profile',
    'Disallow: /login',
    'Disallow: /api',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
  ].join('\n');
});
