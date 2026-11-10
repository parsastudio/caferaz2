<script setup lang="ts">
import type { SiteProductContent } from '~/domain/content.schema';

interface Props {
  selectedGrind: string;
  productCopy: SiteProductContent;
}

defineProps<Props>();

const emit = defineEmits<{
  (e: 'update:selectedGrind', value: string): void;
}>();
</script>

<template>
  <div class="space-y-3.5">
    <label class="text-sm font-black text-stone-300 flex items-center gap-2">
      <span
        class="w-5 h-5 rounded-md bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center text-xs font-black"
      >
        ۳
      </span>
      {{ productCopy.grindStepTitle }}
    </label>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
      <button
        v-for="grind in productCopy.grinds"
        :key="grind.value"
        type="button"
        :class="[
          'p-3 rounded-xl border text-right transition-all duration-150 flex flex-col justify-between gap-1 cursor-pointer',
          selectedGrind === grind.value
            ? 'border-gold-500 bg-gold-500/10 text-gold-400 shadow-sm ring-1 ring-gold-500/25'
            : 'border-stone-800/80 bg-stone-900/30 hover:border-stone-700 text-stone-300',
        ]"
        @click="emit('update:selectedGrind', grind.value)"
      >
        <span class="text-xs font-bold block leading-relaxed">
          {{ grind.value }}
        </span>
        <span class="text-[10px] text-stone-500 leading-normal">
          {{ grind.desc }}
        </span>
      </button>
    </div>
  </div>
</template>
