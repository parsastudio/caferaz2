<script setup lang="ts">
import { Check } from 'lucide-vue-next';

interface Props {
  weights: EspressoWeightOptionDto[];
  selectedWeight: number;
  isCustomWeight: boolean;
  customWeightVal: number;
  allowCustomWeight: boolean;
  minCustomWeightGrams: number;
  maxCustomWeightGrams: number;
  productCopy: SiteProductContent;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  selectPreset: [weight: number];
  enableCustom: [];
  updateCustom: [weight: number];
  blurCustom: [];
}>();

function handleCustomInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const clean = sanitizeNumericString(target.value);
  const numericVal = clean
    ? Math.min(parseInt(clean, 10), props.maxCustomWeightGrams)
    : 0;
  target.value = numericVal === 0 ? '' : String(numericVal);
  emit('updateCustom', numericVal);
}
</script>

<template>
  <section class="pt-7 border-t border-hairline space-y-4">
    <div class="flex items-baseline gap-3">
      <span class="text-xs font-bold text-brass tabular-nums">۰۱</span>
      <h2 class="text-sm font-bold text-ink">
        {{ productCopy.weightStepTitle }}
      </h2>
    </div>

    <div class="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
      <button
        v-for="w in props.weights"
        :key="w.id"
        type="button"
        :aria-pressed="!isCustomWeight && selectedWeight === w.weightGrams"
        :class="[
          'px-4 py-2.5 rounded-lg border text-xs sm:text-[13px] font-semibold transition-colors inline-flex items-center justify-center sm:justify-start gap-2 cursor-pointer',
          !isCustomWeight && selectedWeight === w.weightGrams
            ? 'border-brass bg-brass/10 text-ink'
            : 'border-hairline bg-surface/50 hover:border-hairline-strong text-ink-soft hover:text-ink',
        ]"
        @click="emit('selectPreset', w.weightGrams)"
      >
        <span>{{ w.label }}</span>
        <Check
          v-if="!isCustomWeight && selectedWeight === w.weightGrams"
          class="w-3.5 h-3.5 text-brass shrink-0"
          :stroke-width="2.2"
        />
      </button>

      <button
        v-if="props.allowCustomWeight"
        type="button"
        :aria-pressed="isCustomWeight"
        :class="[
          'col-span-2 sm:col-span-1 px-4 py-2.5 rounded-lg border text-xs sm:text-[13px] font-semibold transition-colors inline-flex items-center justify-center sm:justify-start gap-2 cursor-pointer',
          isCustomWeight
            ? 'border-brass bg-brass/10 text-ink'
            : 'border-hairline bg-surface/50 hover:border-hairline-strong text-ink-soft hover:text-ink',
        ]"
        @click="emit('enableCustom')"
      >
        <span>{{ productCopy.customWeightLabel }}</span>
        <Check
          v-if="isCustomWeight"
          class="w-3.5 h-3.5 text-brass shrink-0"
          :stroke-width="2.2"
        />
      </button>
    </div>

    <Transition name="fade">
      <div
        v-if="props.allowCustomWeight && isCustomWeight"
        class="pt-3 flex flex-wrap items-center gap-3 text-xs"
      >
        <label for="custom-weight-input" class="text-ink-muted font-medium">
          وزن دلخواه (حداقل {{ formatPersianNumber(props.minCustomWeightGrams) }} گرم):
        </label>
        <input
          id="custom-weight-input"
          type="text"
          inputmode="numeric"
          :value="customWeightVal === 0 ? '' : customWeightVal.toString()"
          class="bg-surface-sunken border border-hairline-strong focus:border-brass rounded-lg px-3 py-2 text-sm text-ink outline-none w-28 text-center font-bold tabular-nums"
          @input="handleCustomInput"
          @blur="emit('blurCustom')"
        />
        <span class="font-medium text-ink-soft">
          {{ productCopy.customWeightUnit }}
        </span>
        <span
          v-if="customWeightVal >= props.minCustomWeightGrams"
          class="text-ink-muted mr-auto tabular-nums"
        >
          {{ productCopy.customWeightEquiv }}
          {{ toPersianDigits((customWeightVal / 1000).toFixed(2).replace('.', '٫')) }} کیلوگرم
        </span>
        <span v-else class="text-amber-400 mr-auto font-medium">
          حداقل وزن مجاز {{ formatPersianNumber(props.minCustomWeightGrams) }} گرم است
        </span>
      </div>
    </Transition>
  </section>
</template>
