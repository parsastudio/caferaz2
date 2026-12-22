<script setup lang="ts">
import { Trash2, Coffee } from 'lucide-vue-next';
import type { DetailedCartLine } from '~/composables/useCart';

interface Props {
  line: DetailedCartLine;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  increment: [key: string];
  decrement: [key: string];
  remove: [key: string];
}>();
</script>

<template>
  <div class="flex gap-3 p-3 rounded-2xl bg-stone-950/60 border border-stone-850 text-right">
    <div class="w-16 h-16 rounded-xl overflow-hidden bg-stone-900 border border-stone-800 shrink-0">
      <img
        v-if="props.line.imageUrl"
        :src="props.line.imageUrl"
        :alt="props.line.title"
        class="w-full h-full object-cover"
      />
      <div v-else class="w-full h-full flex items-center justify-center text-stone-600">
        <Coffee class="w-6 h-6" :stroke-width="1.5" />
      </div>
    </div>

    <div class="flex-1 min-w-0 space-y-1.5">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <p class="text-xs font-black text-stone-100 truncate">
            {{ props.line.title }}
          </p>
          <p class="text-[10px] text-stone-400 mt-0.5 truncate">
            <span v-if="props.line.itemType === 'custom_blend'">
              {{ props.line.unitLabel }} • {{ props.line.blend }} • {{ props.line.grind }}
            </span>
            <span v-else>
              {{ props.line.unitLabel }}
            </span>
          </p>
        </div>

        <button
          type="button"
          aria-label="حذف از سبد"
          class="p-1 text-stone-500 hover:text-red-400 transition-colors cursor-pointer shrink-0"
          @click="emit('remove', props.line.key)"
        >
          <Trash2 class="w-3.5 h-3.5" />
        </button>
      </div>

      <div class="flex items-center justify-between gap-2 pt-1">
        <div class="flex items-center gap-1 bg-stone-900 border border-stone-800 rounded-xl p-0.5">
          <button
            type="button"
            aria-label="کاهش تعداد"
            class="w-7 h-7 rounded-lg hover:bg-stone-800 text-stone-200 font-bold text-sm cursor-pointer transition-colors"
            @click="emit('decrement', props.line.key)"
          >
            −
          </button>
          <span class="w-6 text-center text-xs font-black text-stone-100 font-sans tabular-nums">
            {{ toPersianDigits(props.line.quantity) }}
          </span>
          <button
            type="button"
            aria-label="افزایش تعداد"
            :disabled="props.line.quantity >= props.line.maxQuantity"
            class="w-7 h-7 rounded-lg hover:bg-stone-800 text-stone-200 font-bold text-sm cursor-pointer transition-colors disabled:opacity-35"
            @click="emit('increment', props.line.key)"
          >
            +
          </button>
        </div>

        <span class="text-xs font-black text-gold-400 font-sans tabular-nums">
          {{ formatPersianNumber(props.line.lineBasePrice) }}
          <span class="text-[10px] text-stone-400 font-bold">تومان</span>
        </span>
      </div>
    </div>
  </div>
</template>
