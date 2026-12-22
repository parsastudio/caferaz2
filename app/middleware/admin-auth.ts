export default defineNuxtRouteMiddleware(async (to) => {
  const { authStatus } = useAuthState();

  if (authStatus.value.type === 'admin') {
    return;
  }

  try {
    const headers = import.meta.server
      ? useRequestHeaders(['cookie'])
      : undefined;
    const res = await $fetch<{ authenticated: boolean }>(
      '/api/admin/auth/session',
      { headers },
    );

    if (res?.authenticated) {
      return;
    }
  } catch {
    // Redirect to admin-login on error
  }

  return navigateTo({
    path: '/admin-login',
    query: to.fullPath !== '/admin' ? { callbackUrl: to.fullPath } : undefined,
  });
});
