<script setup lang="ts">
import { Coffee, Layers, Scale, Sparkles, Flame } from 'lucide-vue-next';

interface Props {
  items?: OrderPackageItemInput[];
  blend: string;
  grind: string;
  weightGrams: number;
  quantity: number;
  checkoutCopy: SiteCheckoutContent;
  roastInfo?: RoastInfo | null;
}

const props = withDefaults(defineProps<Props>(), {
  items: () => [],
  roastInfo: null,
});

const totalWeightGrams = computed(() => {
  if (props.items.length > 0) {
    return props.items.reduce((sum, it) => sum + it.weightGrams * it.quantity, 0);
  }
  return props.weightGrams * props.quantity;
});
</script>

<template>
  <div
    class="bg-stone-950/60 border border-stone-850 p-3.5 rounded-xl space-y-2.5 text-right font-sans"
  >
    <div
      class="flex items-center justify-between border-b border-stone-850/80 pb-2"
    >
      <span
        class="text-[11px] font-black text-gold-400 flex items-center gap-1.5"
      >
        <Sparkles class="w-3.5 h-3.5 text-gold-500" />
        {{ checkoutCopy.summaryHeading }}
      </span>
      <span
        class="text-[10px] bg-gold-500/10 text-gold-400 border border-gold-500/20 px-2 py-0.5 rounded-full font-bold"
      >
        {{ toPersianDigits(quantity) }} {{ checkoutCopy.packageCountUnit }} ({{
          toPersianDigits((totalWeightGrams / 1000).toFixed(1))
        }}
        کیلوگرم)
      </span>
    </div>

    <div v-if="items.length > 1" class="space-y-1.5 pt-0.5">
      <div
        v-for="(item, idx) in items"
        :key="`${item.blend}-${item.grind}-${item.weightGrams}-${idx}`"
        class="flex flex-wrap items-center justify-between gap-2 bg-stone-900/50 border border-stone-800/70 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-stone-300"
      >
        <div class="flex items-center gap-1.5">
          <span
            class="w-4 h-4 rounded bg-gold-500/15 text-gold-400 text-[10px] flex items-center justify-center font-black"
          >
            {{ toPersianDigits(idx + 1) }}
          </span>
          <span class="text-stone-100">{{ item.blend }}</span>
          <span class="text-stone-500">•</span>
          <span class="text-stone-400 text-[10px]">{{ item.grind }}</span>
        </div>
        <span class="text-gold-400 text-[10px]">
          {{ formatPersianNumber(item.weightGrams) }}
          {{ checkoutCopy.packageWeightUnit }} ×
          {{ toPersianDigits(item.quantity) }}
        </span>
      </div>
    </div>

    <div
      v-else
      class="grid grid-cols-2 gap-2 text-[11px] text-stone-300 font-bold"
    >
      <div class="flex items-center gap-1.5 truncate">
        <Coffee class="w-3.5 h-3.5 text-stone-500 shrink-0" />
        <span class="truncate">{{ blend }}</span>
      </div>
      <div class="flex items-center gap-1.5 truncate">
        <Layers class="w-3.5 h-3.5 text-stone-500 shrink-0" />
        <span class="truncate">{{ grind }}</span>
      </div>
      <div
        class="flex items-center gap-1.5 col-span-2 text-stone-400 text-[10px]"
      >
        <Scale class="w-3.5 h-3.5 text-stone-500 shrink-0" />
        <span>
          {{ checkoutCopy.totalWeightLabel }}
          <b class="text-stone-200">
            {{ formatPersianNumber(totalWeightGrams) }}
            {{ checkoutCopy.packageWeightUnit }}
          </b>
          ({{ toPersianDigits((totalWeightGrams / 1000).toFixed(1).replace('.', '٫')) }} کیلوگرم)
        </span>
      </div>
    </div>

    <div
      v-if="roastInfo"
      class="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg"
    >
      <Flame class="w-3.5 h-3.5 text-emerald-400 shrink-0" />
      <span>
        {{ checkoutCopy.roastGuaranteePrefix }}
        {{ roastInfo.freshnessLabel }} •
        {{ toPersianDigits(roastInfo.formattedDate) }}
      </span>
    </div>
  </div>
</template>
