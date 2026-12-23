<script setup lang="ts">
import { ShoppingBag } from 'lucide-vue-next';

interface Props {
  activeSections: StoreSectionDto[];
}

defineProps<Props>();

const emit = defineEmits<{
  navigate: [path: string];
}>();
</script>

<template>
  <div class="flex flex-col items-center justify-center text-center py-16 px-4 space-y-5">
    <ShoppingBag class="w-8 h-8 text-ink-muted/60" :stroke-width="1.35" />
    <div class="space-y-1.5">
      <p class="text-sm font-bold text-ink">سبد خرید شما خالی است</p>
      <p class="text-xs text-ink-muted leading-6 max-w-xs">
        قهوه اسپرسو فله، قهوه فوری و نوشیدنی‌های گرم را می‌توانید در یک سفارش واحد ثبت کنید.
      </p>
    </div>
    <div class="w-full max-w-[240px] divide-y divide-hairline border-y border-hairline pt-0">
      <button
        v-for="section in activeSections"
        :key="section.id"
        type="button"
        class="w-full py-2.5 text-xs font-semibold text-ink-soft hover:text-brass transition-colors cursor-pointer"
        @click="emit('navigate', section.slug === 'espresso' ? '/' : `/${section.slug}`)"
      >
        {{ section.title }}
      </button>
    </div>
  </div>
</template>
