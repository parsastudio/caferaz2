export default defineEventHandler(async (event) => {
  clearAdminSessionCookie(event);
  const authStatus = await resolveGlobalStatusBarData(event);
  return {
    success: true,
    authStatus,
  };
});
