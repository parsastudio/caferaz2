<script setup lang="ts">
import { Coffee, Layers, Scale, Sparkles, Flame } from 'lucide-vue-next';
import { formatPersianNumber, toPersianDigits } from '~/core/normalizers';
import type { SiteCheckoutContent } from '~/domain/content.schema';
import type { RoastInfo } from '~/domain/shared.schema';

interface Props {
  blend: string;
  grind: string;
  weightGrams: number;
  quantity: number;
  checkoutCopy: SiteCheckoutContent;
  roastInfo?: RoastInfo | null;
}

defineProps<Props>();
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
        {{ toPersianDigits(quantity) }} {{ checkoutCopy.packageCountUnit }}
      </span>
    </div>

    <div class="grid grid-cols-2 gap-2 text-[11px] text-stone-300 font-bold">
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
            {{ formatPersianNumber(weightGrams) }}
            {{ checkoutCopy.packageWeightUnit }}
          </b>
          ({{
            toPersianDigits(((weightGrams * quantity) / 1000).toFixed(1))
          }}
          کیلوگرم)
        </span>
      </div>
      <div
        v-if="roastInfo"
        class="flex items-center gap-1.5 col-span-2 text-[10px] sm:text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg"
      >
        <Flame class="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span>
          تضمین تازگی رست: {{ roastInfo.freshnessLabel }} •
          {{ toPersianDigits(roastInfo.formattedDate) }}
        </span>
      </div>
    </div>
  </div>
</template>
