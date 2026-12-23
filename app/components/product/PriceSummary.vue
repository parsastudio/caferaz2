<script setup lang="ts">
import { ShoppingBag, Flame } from 'lucide-vue-next';

interface Props {
  basePrice: number;
  finalPrice: number;
  isOutOfStock: boolean;
  productCopy: SiteProductContent;
  roastInfo?: RoastInfo | null;
}

const props = withDefaults(defineProps<Props>(), {
  roastInfo: null,
});

const emit = defineEmits<{
  (e: 'checkout'): void;
}>();

const hasDiscount = computed(() => props.finalPrice < props.basePrice);
const discountPercent = computed(() =>
  hasDiscount.value && props.basePrice > 0
    ? Math.round(((props.basePrice - props.finalPrice) / props.basePrice) * 100)
    : 0,
);
</script>

<template>
  <div class="pt-6 border-t-2 border-brass/70 space-y-5">
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div class="space-y-1 text-right">
        <span class="text-xs font-semibold text-ink-soft block">
          {{ productCopy.pricePayableLabel }}
        </span>
        <span class="text-[11px] text-ink-muted block">
          ارسال به تهران و سراسر کشور: {{ POSTPAID_SHIPPING_LABEL }} (یا رایگان برای سفارش‌های مشمول)
        </span>
      </div>

      <div class="flex sm:flex-col items-baseline sm:items-end justify-between gap-1.5">
        <div v-if="hasDiscount" class="inline-flex items-center gap-2 text-xs">
          <span class="text-ink-muted line-through tabular-nums">
            {{ formatPersianNumber(basePrice) }}
          </span>
          <span class="text-emerald-400 font-semibold tabular-nums">
            {{ toPersianDigits(discountPercent) }}٪ {{ productCopy.discountBadge }}
          </span>
        </div>

        <Transition name="pop-scale" mode="out-in">
          <div
            :key="finalPrice"
            class="text-2xl sm:text-3xl font-black text-ink tabular-nums tracking-tight"
          >
            {{ formatPersianNumber(finalPrice) }}
            <span class="text-xs font-medium text-ink-muted mr-1">
              {{ productCopy.currency }}
            </span>
          </div>
        </Transition>
      </div>
    </div>

    <div
      v-if="roastInfo"
      class="flex items-center justify-between text-xs border-y border-hairline py-2.5 text-ink-muted"
    >
      <span class="inline-flex items-center gap-1.5 text-brass font-semibold">
        <Flame class="w-3.5 h-3.5" :stroke-width="1.75" />
        {{ roastInfo.freshnessLabel }}
      </span>
      <span class="tabular-nums">
        {{ toPersianDigits(roastInfo.formattedDate) }}
      </span>
    </div>

    <BaseButton
      size="lg"
      :disabled="isOutOfStock"
      :variant="isOutOfStock ? 'secondary' : 'default'"
      class="w-full h-12 text-sm font-bold"
      @click="emit('checkout')"
    >
      <ShoppingBag class="w-4 h-4 ml-1" :stroke-width="1.8" />
      <span>{{ isOutOfStock ? productCopy.outOfStockButton : 'افزودن به سبد خرید' }}</span>
    </BaseButton>
  </div>
</template>
