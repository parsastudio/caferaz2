<script setup lang="ts">
import type { GlobalStatusBarData } from '~/domain/auth.schema';
import type { SiteContent } from '~/domain/content.schema';

const { authStatus, isLoggingOut, setAuthStatus, logoutUser, logoutAdmin } =
  useAuthState();
const { siteContent, mainProduct } = useSiteData();

// اگر کاربر مستقیماً وارد صفحه‌ای غیر از صفحه اصلی (مانند /login یا /profile) شود،
// پوسته سایت و وضعیت احراز هویت را در SSR بدون نیاز به onMounted هیدراته می‌کنیم (اصل قرمز ۶)
if (!mainProduct.value) {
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

    <LayoutAdminStatusBar
      v-if="authStatus.type === 'admin'"
      :month-sales="authStatus.data.monthSales"
      :pending-orders-count="authStatus.data.pendingOrdersCount"
      :pending-comments-count="authStatus.data.pendingCommentsCount"
      :is-logging-out="isLoggingOut"
      @logout="logoutAdmin"
    />

    <LayoutUserStatusBar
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

    <LayoutAppFooter :content="siteContent.layout" />
    <UiToastContainer />
  </div>
</template>
