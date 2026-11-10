<script setup lang="ts">
import { RotateCcw } from 'lucide-vue-next';

interface Props {
  fallbackMessage?: string;
  retryLabel?: string;
  wrapperClass?: string;
}

const props = withDefaults(defineProps<Props>(), {
  fallbackMessage: '',
  retryLabel: '',
  wrapperClass: 'my-4',
});

const { siteContent } = useSiteData();
</script>

<template>
  <NuxtErrorBoundary>
    <slot />
    <template #error="{ error, clearError }">
      <div
        :class="
          cn(
            'bg-stone-900/30 border border-stone-850 rounded-2xl p-6 text-center space-y-3',
            props.wrapperClass,
          )
        "
      >
        <p class="text-xs font-bold text-stone-300">
          {{
            props.fallbackMessage ||
            error?.message ||
            siteContent.error.widgetErrorDefault
          }}
        </p>
        <BaseButton size="sm" variant="outline" @click="clearError()">
          <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
          {{ props.retryLabel || siteContent.error.widgetErrorRetry }}
        </BaseButton>
      </div>
    </template>
  </NuxtErrorBoundary>
</template>
