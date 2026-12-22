<script setup lang="ts">
import { Flame } from 'lucide-vue-next';

interface Props {
  remainingStockCount: number;
  productCopy: SiteProductContent;
}

const props = defineProps<Props>();

const quantity = defineModel<number>('quantity', { required: true });

function decrement() {
  if (quantity.value > 1) {
    quantity.value -= 1;
  }
}

function increment() {
  if (quantity.value < props.remainingStockCount) {
    quantity.value += 1;
  }
}
</script>

<template>
  <div
    class="p-4 bg-stone-900/25 rounded-2xl border border-stone-800/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
  >
    <div class="space-y-1">
      <span class="text-sm font-black text-stone-300 flex items-center gap-2">
        <span
          class="w-5 h-5 rounded-md bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center text-xs font-black shrink-0"
        >
          ۴
        </span>
        <span>{{ productCopy.quantityStepTitle }}</span>
      </span>

      <span
        v-if="remainingStockCount > 0 && remainingStockCount <= 5"
        class="text-xs text-amber-400 font-bold flex items-center gap-1.5"
      >
        <Flame class="w-3.5 h-3.5 text-amber-500" />
        فقط {{ toPersianDigits(remainingStockCount) }} بسته با این ترکیب باقی مانده است
      </span>
      <span v-else class="text-[11px] text-stone-500 block">
        برای خرید چند ترکیب مختلف، پس از افزودن به سبد دوباره ترکیب بعدی را انتخاب کنید.
      </span>
    </div>

    <div class="flex items-center gap-2 self-end sm:self-auto bg-stone-950 border border-stone-800 rounded-xl p-1">
      <button
        type="button"
        aria-label="کاهش تعداد"
        :disabled="quantity <= 1"
        class="w-9 h-9 rounded-lg hover:bg-stone-900 flex items-center justify-center font-bold text-base text-stone-200 disabled:opacity-35 transition-colors cursor-pointer"
        @click="decrement"
      >
        −
      </button>
      <span
        class="w-9 text-center font-black text-sm text-stone-100 font-sans tabular-nums"
      >
        {{ toPersianDigits(quantity) }}
      </span>
      <button
        type="button"
        aria-label="افزایش تعداد"
        :disabled="quantity >= remainingStockCount"
        class="w-9 h-9 rounded-lg hover:bg-stone-900 flex items-center justify-center font-bold text-base text-stone-200 disabled:opacity-35 transition-colors cursor-pointer"
        @click="increment"
      >
        +
      </button>
    </div>
  </div>
</template>
