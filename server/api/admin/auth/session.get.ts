export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store');
  const authenticated = await isAdminAuthenticated(event);
  return { authenticated };
});
