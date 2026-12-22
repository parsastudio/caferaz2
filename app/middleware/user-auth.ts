export default defineNuxtRouteMiddleware(async () => {
  const { currentUser, setAuthStatus } = useAuthState();

  if (currentUser.value) {
    return;
  }

  try {
    const headers = import.meta.server
      ? useRequestHeaders(['cookie'])
      : undefined;
    const res = await $fetch<{ status: GlobalStatusBarData }>(
      '/api/auth/status',
      { headers },
    );

    if (res?.status) {
      setAuthStatus(res.status);
      if (currentUser.value) {
        return;
      }
    }
  } catch {
    // Redirect unauthenticated users to login
  }

  return navigateTo('/login');
});
