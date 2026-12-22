export function useAuthState() {
  const authStatus = useState<GlobalStatusBarData>(
    'caferaz_auth_status',
    () => ({ type: 'none' }),
  );
  const isLoggingOut = useState<boolean>('caferaz_auth_logging_out', () => false);

  function setAuthStatus(nextStatus: GlobalStatusBarData) {
    authStatus.value = nextStatus;
  }

  const toast = useToast();

  function clearPrivateClientCaches() {
    clearNuxtData([
      'user-profile-orders',
      'admin-orders-list',
      'admin-comments-list',
      'admin-coupons-list',
      'admin-dashboard-summary',
      'admin-pricing-data',
      'admin-sections-list',
      'admin-espresso-data',
      'admin-catalog-list',
      'admin-shipping-config',
      'admin-faqs-list',
      'admin-settings-content',
    ]);
    const draftPacks = useState<CustomizerDraftPack[]>(
      'caferaz_draft_packs',
      () => [],
    );
    draftPacks.value = [];
    const checkoutOpen = useState<boolean>(
      'caferaz_checkout_modal_open',
      () => false,
    );
    checkoutOpen.value = false;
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
      clearPrivateClientCaches();
      authStatus.value = res?.authStatus ?? { type: 'none' };
      await navigateTo('/');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'خطا در خروج از حساب کاربری.'));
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
      clearPrivateClientCaches();
      authStatus.value = res?.authStatus ?? { type: 'none' };
      await navigateTo('/');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'خطا در خروج از پنل مدیریت.'));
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

  return {
    authStatus,
    currentUser,
    isLoggingOut,
    setAuthStatus,
    logoutUser,
    logoutAdmin,
  };
}
