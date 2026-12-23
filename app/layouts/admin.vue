<script setup lang="ts">
useSeoMeta({
  robots: 'noindex, nofollow',
});

const route = useRoute();
const { isLoggingOut, logoutAdmin } = useAuthState();
</script>

<template>
  <div
    class="min-h-screen bg-canvas text-ink flex flex-col md:flex-row overflow-x-clip"
    dir="rtl"
  >
    <NuxtLoadingIndicator color="#df9a42" :height="3" />
    <AdminSidebar
      :current-path="route.path"
      :is-logging-out="isLoggingOut"
      @logout="logoutAdmin"
    />
    <main
      class="flex-1 min-w-0 min-h-screen overflow-y-auto bg-canvas p-4 sm:p-7 lg:p-10 pb-12 md:pb-10"
    >
      <slot />
    </main>
    <ToastContainer />
  </div>
</template>
