export default defineEventHandler(async (event) => {
  clearUserSessionCookie(event);
  const authStatus = await resolveGlobalStatusBarData(event);
  return {
    success: true,
    authStatus,
  };
});
