export default defineEventHandler(async (event) => {
  requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const faqs = await getFaqsFromDb();
  return { faqs };
});
