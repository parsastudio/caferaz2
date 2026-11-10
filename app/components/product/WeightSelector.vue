<script setup lang="ts">
import { Check } from 'lucide-vue-next';
import { toEnglishDigits, toPersianDigits } from '~/core/normalizers';
import type { SiteProductContent } from '~/domain/content.schema';

interface Props {
  selectedWeight: number;
  isCustomWeight: boolean;
  customWeightVal: number;
  productCopy: SiteProductContent;
}

defineProps<Props>();

const emit = defineEmits<{
  (e: 'selectPreset', weight: number): void;
  (e: 'enableCustom'): void;
  (e: 'updateCustom', weight: number): void;
  (e: 'blurCustom'): void;
}>();

const presetWeights = [
  { value: 250, label: '۲۵۰ گرم' },
  { value: 500, label: '۵۰۰ گرم' },
  { value: 1000, label: '۱ کیلوگرم' },
  { value: 2000, label: '۲ کیلوگرم' },
  { value: 5000, label: '۵ کیلوگرم' },
];

function handleCustomInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const cleanVal = toEnglishDigits(target.value).replace(/[^0-9]/g, '');
  const numericVal = parseInt(cleanVal, 10) || 0;
  emit('updateCustom', Math.min(numericVal, 50000));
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

    <div class="grid grid-cols-3 sm:flex sm:flex-wrap gap-2 sm:gap-2.5">
      <button
        v-for="w in presetWeights"
        :key="w.value"
        type="button"
        :class="[
          'p-2.5 sm:px-4 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all duration-150 flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 cursor-pointer',
          !isCustomWeight && selectedWeight === w.value
            ? 'border-gold-500 bg-gold-500/10 text-gold-400 shadow-sm ring-1 ring-gold-500/25'
            : 'border-stone-800/80 bg-stone-900/30 hover:border-stone-700 text-stone-400 hover:text-stone-200',
        ]"
        @click="emit('selectPreset', w.value)"
      >
        <span>{{ w.label }}</span>
        <Check
          v-if="!isCustomWeight && selectedWeight === w.value"
          class="w-3.5 h-3.5 text-gold-500 shrink-0"
        />
      </button>

      <button
        type="button"
        :class="[
          'p-2.5 sm:px-4 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all duration-150 flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 cursor-pointer',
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
        v-if="isCustomWeight"
        class="mt-2.5 p-3.5 bg-stone-900/30 rounded-xl border border-stone-800/80 space-y-2"
      >
        <label class="text-xs font-bold text-stone-400 block">
          {{ productCopy.customWeightInputLabel }}
        </label>
        <div class="flex flex-wrap items-center gap-2 sm:gap-3">
          <input
            type="text"
            inputmode="numeric"
            :value="customWeightVal === 0 ? '' : customWeightVal.toString()"
            class="bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-3 py-2 text-sm text-stone-100 outline-none w-28 sm:w-32 text-center font-bold font-sans"
            @input="handleCustomInput"
            @blur="emit('blurCustom')"
          />
          <span class="text-xs sm:text-sm font-bold text-stone-300">
            {{ productCopy.customWeightUnit }}
          </span>
          <span class="text-xs text-stone-500 mr-auto font-sans">
            ({{ productCopy.customWeightEquiv }}
            {{ toPersianDigits((customWeightVal / 1000).toFixed(2)) }} کیلوگرم)
          </span>
        </div>
      </div>
    </Transition>
  </div>
</template>
