export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const shipping = await getShippingOptionsFromDb();
  return { shipping };
});
