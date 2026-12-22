export default defineEventHandler(async (event) => {
  clearUserSessionCookie(event);
  const authStatus = await resolveGlobalStatusBarData(event, {
    ignoreUser: true,
  });
  return {
    success: true,
    authStatus,
  };
});
