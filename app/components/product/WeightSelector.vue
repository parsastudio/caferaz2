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
  <div class="space-y-3.5">
    <label
      class="text-sm font-black text-stone-300 flex items-center gap-2"
    >
      <span
        class="w-5 h-5 rounded-md bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center text-xs font-black"
      >
        ۱
      </span>
      {{ productCopy.weightStepTitle }}
    </label>

    <div class="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-2.5">
      <button
        v-for="w in props.weights"
        :key="w.id"
        type="button"
        :aria-pressed="!isCustomWeight && selectedWeight === w.weightGrams"
        :class="[
          'p-2.5 sm:px-4 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all duration-150 flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 cursor-pointer',
          !isCustomWeight && selectedWeight === w.weightGrams
            ? 'border-gold-500 bg-gold-500/10 text-gold-400 shadow-sm ring-1 ring-gold-500/25'
            : 'border-stone-800/80 bg-stone-900/30 hover:border-stone-700 text-stone-400 hover:text-stone-200',
        ]"
        @click="emit('selectPreset', w.weightGrams)"
      >
        <span>{{ w.label }}</span>
        <Check
          v-if="!isCustomWeight && selectedWeight === w.weightGrams"
          class="w-3.5 h-3.5 text-gold-500 shrink-0"
        />
      </button>

      <button
        v-if="props.allowCustomWeight"
        type="button"
        :aria-pressed="isCustomWeight"
        :class="[
          'col-span-2 sm:col-span-1 p-2.5 sm:px-4 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all duration-150 flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 cursor-pointer',
          isCustomWeight
            ? 'border-gold-500 bg-gold-500/10 text-gold-400 shadow-sm ring-1 ring-gold-500/25'
            : 'border-stone-800/80 bg-stone-900/30 hover:border-stone-700 text-stone-400 hover:text-stone-200',
        ]"
        @click="emit('enableCustom')"
      >
        <span>{{ productCopy.customWeightLabel }}</span>
        <Check
          v-if="isCustomWeight"
          class="w-3.5 h-3.5 text-gold-500 shrink-0"
        />
      </button>
    </div>

    <Transition name="fade">
      <div
        v-if="props.allowCustomWeight && isCustomWeight"
        class="mt-2.5 p-3.5 bg-stone-900/30 rounded-xl border border-stone-800/80 space-y-2"
      >
        <label for="custom-weight-input" class="text-xs font-bold text-stone-400 block">
          وزن مورد نظر خود را به گرم (حداقل {{ formatPersianNumber(props.minCustomWeightGrams) }} گرم) وارد کنید:
        </label>
        <div class="flex flex-wrap items-center gap-2 sm:gap-3">
          <input
            id="custom-weight-input"
            type="text"
            inputmode="numeric"
            :value="customWeightVal === 0 ? '' : customWeightVal.toString()"
            class="bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-3 py-2 text-sm text-stone-100 outline-none w-28 sm:w-32 text-center font-bold font-sans tabular-nums"
            @input="handleCustomInput"
            @blur="emit('blurCustom')"
          />
          <span class="text-xs sm:text-sm font-bold text-stone-300">
            {{ productCopy.customWeightUnit }}
          </span>
          <span
            v-if="customWeightVal >= props.minCustomWeightGrams"
            class="text-xs text-stone-500 mr-auto font-sans"
          >
            ({{ productCopy.customWeightEquiv }}
            {{ toPersianDigits((customWeightVal / 1000).toFixed(2).replace('.', '٫')) }} کیلوگرم)
          </span>
          <span v-else class="text-xs text-amber-400 mr-auto font-bold">
            حداقل وزن مجاز {{ formatPersianNumber(props.minCustomWeightGrams) }} گرم است
          </span>
        </div>
      </div>
    </Transition>
  </div>
</template>
