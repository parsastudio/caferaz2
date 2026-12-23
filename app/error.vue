<script setup lang="ts">
import { Coffee, Home, AlertTriangle, RotateCcw } from 'lucide-vue-next';

interface Props {
  error: {
    statusCode?: number;
    statusMessage?: string;
    message?: string;
  };
}

const props = defineProps<Props>();

const { siteContent } = useSiteData();
const errCopy = computed(
  () => siteContent.value?.error ?? DEFAULT_SITE_CONTENT.error,
);
const isNotFound = computed(() => props.error?.statusCode === 404);

function handleGoHome() {
  clearError({ redirect: '/' });
}

function handleRetry() {
  if (isNotFound.value) {
    handleGoHome();
    return;
  }
  clearError();
}
</script>

<template>
  <div
    class="min-h-screen bg-canvas flex flex-col justify-center items-center px-6 py-16 text-center"
    dir="rtl"
  >
    <NuxtLoadingIndicator color="#df9a42" :height="3" />
    <div class="max-w-md w-full border-y border-hairline py-12 space-y-5">
      <template v-if="isNotFound">
        <Coffee class="w-8 h-8 text-brass mx-auto" :stroke-width="1.4" />
        <span class="text-xs font-bold text-brass tracking-widest block tabular-nums">
          {{ errCopy.notFoundCode }}
        </span>
        <h1 class="text-2xl sm:text-3xl font-black text-ink">
          {{ errCopy.notFoundTitle }}
        </h1>
        <p class="text-xs sm:text-sm text-ink-muted leading-7">
          {{ errCopy.notFoundDesc }}
        </p>
        <BaseButton size="default" class="px-6 text-xs font-bold" @click="handleGoHome">
          <Home class="w-4 h-4" />
          <span>{{ errCopy.notFoundHomeBtn }}</span>
        </BaseButton>
      </template>

      <template v-else>
        <AlertTriangle class="w-8 h-8 text-destructive mx-auto" :stroke-width="1.4" />
        <h1 class="text-xl font-black text-ink">
          {{ errCopy.errorTitle }}
        </h1>
        <p class="text-xs sm:text-sm text-ink-muted leading-7">
          {{ error?.statusMessage || errCopy.errorDesc }}
        </p>
        <BaseButton size="default" class="px-6 text-xs font-bold" @click="handleRetry">
          <RotateCcw class="w-4 h-4" />
          <span>{{ errCopy.errorRetryBtn }}</span>
        </BaseButton>
      </template>
    </div>
  </div>
</template>
