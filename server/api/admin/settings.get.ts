export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const [siteContent, productRow] = await Promise.all([
    getSiteContentFromDb(),
    getActiveMainProduct(),
  ]);

  return {
    siteContent,
    product: productRow
      ? {
          id: productRow.id,
          name: productRow.name,
          description: productRow.description,
        }
      : null,
  };
});
