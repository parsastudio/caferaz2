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
    <template #error="{ clearError }">
      <div
        :class="
          cn(
            'border-y border-hairline py-8 px-4 text-center space-y-3',
            props.wrapperClass,
          )
        "
      >
        <p class="text-xs font-medium text-ink-soft">
          {{ props.fallbackMessage || siteContent.error.widgetErrorDefault }}
        </p>
        <BaseButton size="sm" variant="outline" @click="clearError()">
          <RotateCcw class="w-3.5 h-3.5 ml-1" />
          {{ props.retryLabel || siteContent.error.widgetErrorRetry }}
        </BaseButton>
      </div>
    </template>
  </NuxtErrorBoundary>
</template>
