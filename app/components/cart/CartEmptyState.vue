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
  <div class="flex flex-col items-center justify-center text-center py-12 px-4 space-y-5">
    <div
      class="w-16 h-16 rounded-3xl bg-gold-500/10 border border-gold-500/20 text-gold-400 flex items-center justify-center"
    >
      <ShoppingBag class="w-8 h-8" :stroke-width="1.5" />
    </div>
    <div class="space-y-1.5">
      <p class="text-sm font-black text-stone-100">سبد خرید شما فعلاً خالی است</p>
      <p class="text-xs text-stone-400 leading-relaxed max-w-xs">
        می‌توانید قهوه اسپرسو فله، قهوه فوری و سایر محصولات را در یک سفارش واحد انتخاب کنید.
      </p>
    </div>
    <div class="flex flex-wrap justify-center gap-2 pt-1">
      <button
        v-for="section in activeSections"
        :key="section.id"
        type="button"
        class="px-4 py-2 rounded-xl text-xs font-bold bg-stone-900 hover:bg-gold-500 hover:text-stone-950 border border-stone-800 hover:border-gold-500 text-stone-200 transition-all cursor-pointer"
        @click="emit('navigate', section.slug === 'espresso' ? '/' : `/${section.slug}`)"
      >
        {{ section.title }}
      </button>
    </div>
  </div>
</template>
