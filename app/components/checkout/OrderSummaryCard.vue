<script setup lang="ts">
import { Flame } from 'lucide-vue-next';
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
  <div class="border-y border-hairline py-3.5 space-y-3 text-right">
    <div class="flex items-baseline justify-between gap-2">
      <span class="text-xs font-bold text-ink">
        {{ checkoutCopy.summaryHeading }}
      </span>
      <span class="text-[11px] text-ink-muted tabular-nums">
        {{ toPersianDigits(totalCount) }} قلم
      </span>
    </div>

    <ul class="divide-y divide-hairline/70">
      <li
        v-for="line in props.lines"
        :key="line.key"
        class="py-2 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-xs"
      >
        <div class="min-w-0 space-y-0.5">
          <p class="font-semibold text-ink-soft leading-snug">
            {{ line.title }}
          </p>
          <p
            v-if="line.itemType === 'custom_blend'"
            class="text-[11px] text-ink-muted leading-5"
          >
            {{ line.unitLabel }} — {{ line.blend }} —
            <span :class="line.grind ? '' : 'text-brass font-medium'">
              {{ line.grind || 'آسیاب انتخاب نشده' }}
            </span>
          </p>
          <p v-else-if="line.unitLabel" class="text-[11px] text-ink-muted">
            {{ line.unitLabel }}
          </p>
        </div>

        <span class="text-[11px] font-semibold text-brass shrink-0 tabular-nums mt-0.5">
          × {{ toPersianDigits(line.quantity) }}
        </span>
      </li>
    </ul>

    <div
      v-if="roastInfo && props.lines.some((l) => l.itemType === 'custom_blend')"
      class="pt-2.5 border-t border-hairline/70 flex items-center gap-1.5 text-[11px] font-medium text-emerald-400"
    >
      <Flame class="w-3.5 h-3.5 shrink-0" :stroke-width="1.6" />
      <span>
        {{ checkoutCopy.roastGuaranteePrefix }}
        {{ roastInfo.freshnessLabel }} —
        {{ toPersianDigits(roastInfo.formattedDate) }}
      </span>
    </div>
  </div>
</template>
