<script setup lang="ts">
import { Flame } from 'lucide-vue-next';
import { toPersianDigits } from '~/core/normalizers';
import type { SiteProductContent } from '~/domain/content.schema';

interface Props {
  quantity: number;
  remainingStockCount: number;
  productCopy: SiteProductContent;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: 'update:quantity', value: number): void;
}>();

function decrement() {
  if (props.quantity > 1) {
    emit('update:quantity', props.quantity - 1);
  }
}

function increment() {
  if (props.quantity < props.remainingStockCount) {
    emit('update:quantity', props.quantity + 1);
  }
}
</script>

<template>
  <div
    class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-stone-900/25 rounded-xl border border-stone-800/80 shadow-sm"
  >
    <div class="space-y-1">
      <span class="text-xs font-black text-stone-300 block">
        ۴. {{ productCopy.quantityStepTitle }}
      </span>
      <span
        v-if="remainingStockCount > 0 && remainingStockCount <= 5"
        class="text-xs text-amber-400 font-bold flex items-center gap-1.5"
      >
        <Flame class="w-3.5 h-3.5 text-amber-500" />
        {{ productCopy.stockWarningText }}
      </span>
    </div>

    <div class="flex items-center gap-2">
      <button
        type="button"
        :disabled="quantity <= 1"
        class="w-10 h-10 rounded-lg bg-stone-950 border border-stone-800/80 hover:border-stone-700 hover:text-stone-100 flex items-center justify-center font-bold text-lg text-stone-300 disabled:opacity-35 transition-colors cursor-pointer"
        @click="decrement"
      >
        -
      </button>
      <span class="w-10 text-center font-bold text-base text-stone-100 font-sans">
        {{ toPersianDigits(quantity) }}
      </span>
      <button
        type="button"
        :disabled="quantity >= remainingStockCount"
        class="w-10 h-10 rounded-lg bg-stone-950 border border-stone-800/80 hover:border-stone-700 hover:text-stone-100 flex items-center justify-center font-bold text-lg text-stone-300 disabled:opacity-35 transition-colors cursor-pointer"
        @click="increment"
      >
        +
      </button>
    </div>
  </div>
</template>
