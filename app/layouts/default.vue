<script setup lang="ts">
const { authStatus, isLoggingOut, logoutUser, logoutAdmin } = useAuthState();
const { siteContent } = useSiteData();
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
