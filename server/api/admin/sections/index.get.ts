export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const sections = await getStoreSectionsFromDb(false);
  return { sections };
});
