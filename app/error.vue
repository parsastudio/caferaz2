<script setup lang="ts">
import { Coffee, Home, AlertTriangle, RotateCcw } from 'lucide-vue-next';
import { DEFAULT_SITE_CONTENT } from '~/domain/content.schema';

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
</script>

<template>
  <div
    class="min-h-screen bg-stone-950 flex flex-col justify-center items-center p-6 text-center font-sans"
    dir="rtl"
  >
    <NuxtLoadingIndicator color="#df9a42" :height="3" />
    <template v-if="isNotFound">
      <div
        class="w-20 h-20 rounded-3xl bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center text-4xl mb-6 animate-pulse"
      >
        <Coffee class="w-10 h-10" />
      </div>

      <span
        class="text-sm font-black text-gold-500 tracking-widest uppercase mb-2"
      >
        {{ errCopy.notFoundCode }}
      </span>
      <h1 class="text-2xl md:text-3xl font-black text-stone-100 mb-3">
        {{ errCopy.notFoundTitle }}
      </h1>
      <p
        class="text-xs md:text-sm text-stone-400 max-w-sm leading-relaxed mb-8"
      >
        {{ errCopy.notFoundDesc }}
      </p>

      <BaseButton
        class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-black px-6 py-3 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-gold-500/10"
        @click="handleGoHome"
      >
        <Home class="w-4 h-4" />
        <span>{{ errCopy.notFoundHomeBtn }}</span>
      </BaseButton>
    </template>

    <template v-else>
      <div
        class="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-6"
      >
        <AlertTriangle class="w-8 h-8" />
      </div>

      <h1 class="text-xl font-black text-stone-100 mb-2">
        {{ errCopy.errorTitle }}
      </h1>
      <p class="text-xs text-stone-400 max-w-sm leading-relaxed mb-6">
        {{ error?.statusMessage || errCopy.errorDesc }}
      </p>

      <BaseButton
        class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-black px-6 py-2.5 rounded-xl text-xs flex items-center gap-2"
        @click="handleGoHome"
      >
        <RotateCcw class="w-4 h-4" />
        <span>{{ errCopy.errorRetryBtn }}</span>
      </BaseButton>
    </template>
  </div>
</template>
