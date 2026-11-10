import type { GlobalStatusBarData } from '~/domain/auth.schema';

export function useAuthState() {
  const authStatus = useState<GlobalStatusBarData>(
    'caferaz_auth_status',
    () => ({ type: 'none' }),
  );
  const isLoggingOut = useState<boolean>('caferaz_auth_logging_out', () => false);

  function setAuthStatus(nextStatus: GlobalStatusBarData) {
    authStatus.value = nextStatus;
  }

  async function refreshAuthStatus() {
    try {
      const res = await $fetch<{ status: GlobalStatusBarData }>(
        '/api/auth/status',
      );
      if (res?.status) {
        authStatus.value = res.status;
      }
    } catch {
      // Keep current state on network failure
    }
  }

  async function logoutUser() {
    if (isLoggingOut.value) return;
    isLoggingOut.value = true;
    try {
      const res = await $fetch<{
        success: boolean;
        authStatus: GlobalStatusBarData;
      }>('/api/auth/logout', {
        method: 'POST',
      });
      if (res?.authStatus) {
        authStatus.value = res.authStatus;
      } else {
        authStatus.value = { type: 'none' };
      }
      await navigateTo('/');
    } finally {
      isLoggingOut.value = false;
    }
  }

  async function logoutAdmin() {
    if (isLoggingOut.value) return;
    isLoggingOut.value = true;
    try {
      const res = await $fetch<{
        success: boolean;
        authStatus?: GlobalStatusBarData;
      }>('/api/admin/auth/logout', {
        method: 'POST',
      });
      authStatus.value = res?.authStatus ?? { type: 'none' };
      await navigateTo('/');
    } finally {
      isLoggingOut.value = false;
    }
  }

  const currentUser = computed(() =>
    authStatus.value.type === 'user' ? authStatus.value.data.user : null,
  );

  const isAdmin = computed(() => authStatus.value.type === 'admin');

  return {
    authStatus,
    currentUser,
    isAdmin,
    isLoggingOut,
    setAuthStatus,
    refreshAuthStatus,
    logoutUser,
    logoutAdmin,
  };
}
