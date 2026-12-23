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
  <section
    class="pt-7 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-4"
  >
    <div class="space-y-1">
      <div class="flex items-baseline gap-3">
        <span class="text-xs font-bold text-brass tabular-nums">۰۴</span>
        <h2 class="text-sm font-bold text-ink">
          {{ productCopy.quantityStepTitle }}
        </h2>
      </div>

      <span
        v-if="remainingStockCount > 0 && remainingStockCount <= 5"
        class="text-xs text-amber-400 font-medium inline-flex items-center gap-1.5"
      >
        <Flame class="w-3.5 h-3.5 text-amber-400" :stroke-width="1.75" />
        موجودی محدود: {{ toPersianDigits(remainingStockCount) }} بسته با این ترکیب
      </span>
      <span v-else class="text-xs text-ink-muted block">
        برای سفارش چند ترکیب مختلف، پس از افزودن به سبد ترکیب بعدی را انتخاب کنید.
      </span>
    </div>

    <div class="inline-flex items-center self-start sm:self-auto bg-surface-sunken border border-hairline-strong rounded-lg p-1">
      <button
        type="button"
        aria-label="کاهش تعداد"
        :disabled="quantity <= 1"
        class="size-9 rounded-md hover:bg-surface-elevated flex items-center justify-center font-bold text-base text-ink-soft disabled:opacity-30 transition-colors cursor-pointer"
        @click="decrement"
      >
        −
      </button>
      <span class="w-10 text-center font-bold text-sm text-ink tabular-nums">
        {{ toPersianDigits(quantity) }}
      </span>
      <button
        type="button"
        aria-label="افزایش تعداد"
        :disabled="quantity >= remainingStockCount"
        class="size-9 rounded-md hover:bg-surface-elevated flex items-center justify-center font-bold text-base text-brass disabled:opacity-30 transition-colors cursor-pointer"
        @click="increment"
      >
        +
      </button>
    </div>
  </section>
</template>
