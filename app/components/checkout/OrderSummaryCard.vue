<script setup lang="ts">
import { Coffee, Package, Sparkles, Flame } from 'lucide-vue-next';
import type { DetailedCartLine } from '~/composables/useCart';

interface Props {
  lines: DetailedCartLine[];
  checkoutCopy: SiteCheckoutContent;
  roastInfo?: RoastInfo | null;
}

const props = withDefaults(defineProps<Props>(), {
  roastInfo: null,
});

const totalCount = computed(() =>
  props.lines.reduce((sum, l) => sum + l.quantity, 0),
);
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
        {{ toPersianDigits(totalCount) }} قلم
      </span>
    </div>

    <div class="space-y-1.5 pt-0.5">
      <div
        v-for="line in props.lines"
        :key="line.key"
        class="flex items-center justify-between gap-2 bg-stone-900/50 border border-stone-800/70 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-stone-300"
      >
        <div class="flex items-center gap-1.5 min-w-0">
          <Coffee
            v-if="line.itemType === 'custom_blend'"
            class="w-3.5 h-3.5 text-gold-400 shrink-0"
          />
          <Package v-else class="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span class="text-stone-100 truncate">
            {{ line.itemType === 'custom_blend' ? `${line.blend} • ${line.grind}` : line.title }}
          </span>
        </div>
        <span class="text-gold-400 text-[10px] shrink-0">
          {{ line.unitLabel }} × {{ toPersianDigits(line.quantity) }}
        </span>
      </div>
    </div>

    <div
      v-if="roastInfo && props.lines.some((l) => l.itemType === 'custom_blend')"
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
