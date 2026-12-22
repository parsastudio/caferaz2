<script setup lang="ts">
const route = useRoute();
const { authStatus, isLoggingOut, setAuthStatus, logoutUser, logoutAdmin } =
  useAuthState();
const { siteContent, mainProduct } = useSiteData();

// در صفحه اصلی خود index.vue از طریق /api/bootstrap کل داده پوسته و احراز هویت را دریافت می‌کند؛
// در سایر صفحات فقط در صورت بارگذاری مستقیم، /api/site-shell فراخوانی می‌شود تا دابل-فچ رخ ندهد.
if (route.path !== '/' && !mainProduct.value) {
  const { data: shellData } = await useFetch<{
    siteContent: SiteContent;
    authStatus: GlobalStatusBarData;
  }>('/api/site-shell', {
    key: 'caferaz-site-shell',
  });

  if (shellData.value) {
    siteContent.value = shellData.value.siteContent;
    setAuthStatus(shellData.value.authStatus);
  }
}
</script>

<template>
  <div class="min-h-screen flex flex-col bg-background text-foreground" dir="rtl">
    <NuxtLoadingIndicator color="#df9a42" :height="3" />

    <AdminStatusBar
      v-if="authStatus.type === 'admin'"
      :month-sales="authStatus.data.monthSales"
      :pending-orders-count="authStatus.data.pendingOrdersCount"
      :pending-comments-count="authStatus.data.pendingCommentsCount"
      :is-logging-out="isLoggingOut"
      @logout="logoutAdmin"
    />

    <UserStatusBar
      v-else-if="authStatus.type === 'user'"
      :user="authStatus.data.user"
      :pending-user-orders-count="authStatus.data.pendingUserOrdersCount"
      :layout-copy="siteContent.layout"
      :is-logging-out="isLoggingOut"
      @logout="logoutUser"
    />

    <main class="flex-grow">
      <slot />
    </main>

    <AppFooter :content="siteContent.layout" />
    <ToastContainer />
  </div>
</template>
