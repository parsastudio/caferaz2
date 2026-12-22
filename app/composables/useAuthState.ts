export function useAuthState() {
  const authStatus = useState<GlobalStatusBarData>(
    'caferaz_auth_status',
    () => ({ type: 'none' }),
  );
  const isLoggingOut = useState<boolean>('caferaz_auth_logging_out', () => false);

  function setAuthStatus(nextStatus: GlobalStatusBarData) {
    authStatus.value = nextStatus;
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

  const currentUser = computed(() => {
    if (authStatus.value.type === 'user') return authStatus.value.data.user;
    if (authStatus.value.type === 'admin') {
      return authStatus.value.data.activeCustomer ?? null;
    }
    return null;
  });

  const isAdmin = computed(() => authStatus.value.type === 'admin');

  return {
    authStatus,
    currentUser,
    isAdmin,
    isLoggingOut,
    setAuthStatus,
    logoutUser,
    logoutAdmin,
  };
}
