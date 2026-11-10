import type { GlobalStatusBarData } from '~/domain/auth.schema';

export default defineNuxtRouteMiddleware(async () => {
  const { authStatus, setAuthStatus } = useAuthState();

  if (authStatus.value.type === 'admin') {
    return;
  }

  try {
    const headers = import.meta.server
      ? useRequestHeaders(['cookie'])
      : undefined;
    const res = await $fetch<{ status: GlobalStatusBarData }>(
      '/api/auth/status',
      {
        headers,
      },
    );

    if (res?.status) {
      setAuthStatus(res.status);
      if (res.status.type === 'admin') {
        return;
      }
    }
  } catch {
    // Redirect to admin-login on error
  }

  return navigateTo('/admin-login');
});
