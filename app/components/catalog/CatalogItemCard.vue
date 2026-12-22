<script setup lang="ts">
import { Plus, Coffee } from 'lucide-vue-next';

interface Props {
  item: CatalogItemDto;
  quantityInCart: number;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  add: [item: CatalogItemDto];
  increment: [item: CatalogItemDto];
  decrement: [item: CatalogItemDto];
}>();

const imgError = ref(false);
const isOutOfStock = computed(
  () => props.item.trackStock && props.item.stockCount <= 0,
);
const canIncrement = computed(
  () => !props.item.trackStock || props.quantityInCart < props.item.stockCount,
);
</script>

<template>
  <article
    class="group bg-stone-900/35 border border-stone-800/80 hover:border-gold-500/40 rounded-3xl overflow-hidden flex flex-col justify-between transition-all duration-200 shadow-sm hover:shadow-xl hover:shadow-black/30"
    dir="rtl"
  >
    <div>
      <div class="relative aspect-square bg-stone-950 overflow-hidden">
        <img
          v-if="props.item.imageUrl && !imgError"
          :src="props.item.imageUrl"
          :alt="props.item.title"
          class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
          @error="imgError = true"
        />
        <div
          v-else
          class="w-full h-full bg-gradient-to-br from-stone-900 to-stone-950 flex flex-col items-center justify-center text-stone-700 gap-2"
        >
          <Coffee class="w-12 h-12 text-gold-500/30" :stroke-width="1.25" />
        </div>

        <span
          v-if="props.item.badgeText"
          class="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-black bg-gold-500 text-stone-950 shadow-md"
        >
          {{ props.item.badgeText }}
        </span>

        <span
          v-if="isOutOfStock"
          class="absolute inset-0 bg-stone-950/65 backdrop-blur-[2px] flex items-center justify-center text-xs font-black text-red-400"
        >
          ناموجود
        </span>
      </div>

      <div class="p-4 space-y-1.5 text-right">
        <span class="text-[11px] font-bold text-gold-400 block">
          {{ props.item.unitLabel }}
        </span>
        <h3 class="text-sm font-black text-stone-100 leading-snug line-clamp-1">
          {{ props.item.title }}
        </h3>
        <p class="text-[11px] text-stone-400 leading-relaxed line-clamp-2 min-h-[2.2rem]">
          {{ props.item.subtitle || props.item.description }}
        </p>
      </div>
    </div>

    <div class="px-4 pb-4 pt-2 border-t border-stone-850/70 flex items-center justify-between gap-2">
      <div class="text-right">
        <span class="text-sm sm:text-base font-black text-stone-100 font-sans tabular-nums">
          {{ formatPersianNumber(props.item.price) }}
        </span>
        <span class="text-[10px] text-stone-400 font-bold mr-1">تومان</span>
      </div>

      <div
        v-if="props.quantityInCart > 0"
        class="flex items-center gap-1 bg-gold-500/10 border border-gold-500/40 rounded-xl p-0.5 shrink-0"
      >
        <button
          type="button"
          aria-label="کاهش تعداد"
          class="w-7 h-7 rounded-lg hover:bg-gold-500/20 text-gold-400 font-black text-sm cursor-pointer transition-colors"
          @click="emit('decrement', props.item)"
        >
          −
        </button>
        <span class="w-6 text-center text-xs font-black text-gold-300 font-sans tabular-nums">
          {{ toPersianDigits(props.quantityInCart) }}
        </span>
        <button
          type="button"
          aria-label="افزایش تعداد"
          :disabled="!canIncrement"
          class="w-7 h-7 rounded-lg hover:bg-gold-500/20 text-gold-400 font-black text-sm cursor-pointer transition-colors disabled:opacity-35"
          @click="emit('increment', props.item)"
        >
          +
        </button>
      </div>

      <BaseButton
        v-else
        size="sm"
        :disabled="isOutOfStock"
        class="rounded-xl px-3.5 h-8 text-xs font-black shrink-0"
        @click="emit('add', props.item)"
      >
        <Plus class="w-3.5 h-3.5 ml-1" />
        {{ isOutOfStock ? 'ناموجود' : 'افزودن' }}
      </BaseButton>
    </div>
  </article>
</template>
