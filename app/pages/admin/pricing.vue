<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

await navigateTo('/admin/espresso', { replace: true });
</script>

<template>
  <div class="p-8 text-center text-xs text-stone-400">
    در حال انتقال به تنظیمات اسپرسو فله...
  </div>
</template>
