export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store');

  const [siteContent, authStatus, activeSections, shipping] = await Promise.all([
    getSiteContentFromDb(),
    resolveGlobalStatusBarData(event),
    getStoreSectionsFromDb(true),
    getShippingOptionsFromDb(),
  ]);

  return {
    siteContent,
    authStatus,
    activeSections,
    shipping,
  };
});
