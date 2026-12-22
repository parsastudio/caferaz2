export default defineEventHandler(async (event) => {
  if (await isAdminAuthenticated(event)) {
    const storedCreds = await getAdminCredentialsFromDb();
    if (storedCreds) {
      await saveAdminCredentialsToDb({
        ...storedCreds,
        sessionVersion: generateId('sv'),
      });
    }
  }

  clearAdminSessionCookie(event);
  const authStatus = await resolveGlobalStatusBarData(event, {
    ignoreAdmin: true,
  });
  return {
    success: true,
    authStatus,
  };
});
