<script setup lang="ts">
import { ShoppingBag, Percent, Sparkles, Flame } from 'lucide-vue-next';

interface Props {
  basePrice: number;
  finalPrice: number;
  isOutOfStock: boolean;
  productCopy: SiteProductContent;
  roastInfo?: RoastInfo | null;
  totalWeightGrams?: number;
  freeShippingMinWeightGrams?: number | null;
}

const props = withDefaults(defineProps<Props>(), {
  totalWeightGrams: 500,
  freeShippingMinWeightGrams: null,
});

const emit = defineEmits<{
  (e: 'checkout'): void;
}>();

const hasDiscount = computed(() => props.finalPrice < props.basePrice);

const shippingHintText = computed(() => {
  if (
    props.freeShippingMinWeightGrams &&
    props.freeShippingMinWeightGrams > 0
  ) {
    if (props.totalWeightGrams >= props.freeShippingMinWeightGrams) {
      return props.productCopy.freeShippingUnlockedText;
    }
    const minKg = (props.freeShippingMinWeightGrams / 1000)
      .toFixed(1)
      .replace(/\.0$/, '');
    return `${props.productCopy.freeShippingThresholdPrefix} ${toPersianDigits(minKg)} ${props.productCopy.freeShippingThresholdSuffix}`;
  }
  return props.productCopy.freeShippingSubLabel;
});
const discountPercent = computed(() =>
  hasDiscount.value && props.basePrice > 0
    ? Math.round(((props.basePrice - props.finalPrice) / props.basePrice) * 100)
    : 0,
);
</script>

<template>
  <div
    class="relative overflow-hidden p-4 sm:p-6 border border-stone-800/90 bg-stone-900/30 rounded-2xl space-y-3.5 sm:space-y-4 shadow-2xl shadow-black/80 ring-1 ring-white/5"
  >
    <div
      class="absolute top-0 right-0 w-32 h-32 bg-gold-500/5 rounded-full blur-2xl pointer-events-none"
    />

    <div
      class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4 relative z-10"
    >
      <div class="space-y-0.5 text-right">
        <span class="text-xs font-bold text-stone-300 flex items-center gap-1">
          <Sparkles class="w-3.5 h-3.5 text-gold-500 shrink-0" />
          {{ productCopy.pricePayableLabel }}
        </span>
        <span
          :class="[
            'text-[10px] font-bold block',
            freeShippingMinWeightGrams &&
            totalWeightGrams >= freeShippingMinWeightGrams
              ? 'text-emerald-400'
              : 'text-stone-400',
          ]"
        >
          {{ shippingHintText }}
        </span>
      </div>

      <div
        class="flex items-center justify-between sm:justify-end sm:flex-col sm:items-end gap-1 w-full sm:w-auto pt-1 sm:pt-0 border-t border-stone-850/60 sm:border-t-0"
      >
        <div v-if="hasDiscount" class="flex items-center gap-1.5">
          <span class="text-[11px] text-stone-500 line-through font-sans">
            {{ formatPersianNumber(basePrice) }}
          </span>
          <span
            class="text-[9px] sm:text-[10px] bg-red-500/10 border border-red-500/20 text-red-400 px-1.5 py-0.5 rounded-md font-bold flex items-center gap-0.5"
          >
            <Percent class="w-2.5 h-2.5" />
            {{ toPersianDigits(discountPercent) }}٪
            {{ productCopy.discountBadge }}
          </span>
        </div>
        <Transition name="pop-scale" mode="out-in">
          <div
            :key="finalPrice"
            class="text-xl sm:text-2xl lg:text-3xl font-black text-gold-400 font-sans tracking-tight"
          >
            {{ formatPersianNumber(finalPrice) }}
            <span class="text-xs sm:text-sm font-bold text-stone-400">
              {{ productCopy.currency }}
            </span>
          </div>
        </Transition>
      </div>
    </div>

    <div
      v-if="roastInfo"
      class="flex items-center justify-between bg-stone-950/70 border border-gold-500/20 px-3.5 py-2 rounded-xl text-xs text-stone-300 relative z-10"
    >
      <span class="flex items-center gap-1.5 font-bold text-gold-400">
        <Flame
          class="w-3.5 h-3.5 text-gold-500 fill-gold-500/20 animate-pulse"
        />
        {{ roastInfo.freshnessLabel }}
      </span>
      <span class="text-[11px] text-stone-400 font-sans">
        {{ toPersianDigits(roastInfo.formattedDate) }}
      </span>
    </div>

    <BaseButton
      :disabled="isOutOfStock"
      :variant="isOutOfStock ? 'secondary' : 'default'"
      class="w-full py-6 text-sm md:text-base font-black rounded-xl shadow-lg bg-gold-500 hover:bg-gold-600 text-stone-950 disabled:bg-stone-800 disabled:text-stone-500 relative z-10"
      @click="emit('checkout')"
    >
      <ShoppingBag class="w-5 h-5 ml-2" />
      {{
        isOutOfStock
          ? productCopy.outOfStockButton
          : productCopy.orderCheckoutButton
      }}
    </BaseButton>
  </div>
</template>
