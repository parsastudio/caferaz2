<script setup lang="ts">
import { Plus, Minus } from 'lucide-vue-next';

interface Props {
  item: CatalogItemDto;
  quantityInCart: number;
  compact?: boolean;
  fullWidth?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  compact: false,
  fullWidth: false,
});

const emit = defineEmits<{
  add: [item: CatalogItemDto];
  increment: [item: CatalogItemDto];
  decrement: [item: CatalogItemDto];
}>();

const isOutOfStock = computed(() => isCatalogItemOutOfStock(props.item));
const canIncrement = computed(
  () => !props.item.trackStock || props.quantityInCart < props.item.stockCount,
);
</script>

<template>
  <div
    v-if="props.quantityInCart > 0"
    :class="[
      'inline-flex items-center justify-between bg-surface-elevated border border-brass/45 rounded-lg select-none',
      props.fullWidth ? 'w-full h-11 px-1.5' : props.compact ? 'h-8 px-0.5 gap-1' : 'h-9 px-1 gap-1.5',
    ]"
  >
    <button
      type="button"
      aria-label="کاهش تعداد"
      :class="[
        'inline-flex items-center justify-center rounded-md text-ink-soft hover:text-ink hover:bg-canvas/60 transition-colors cursor-pointer',
        props.fullWidth ? 'size-8' : 'size-7',
      ]"
      @click.stop="emit('decrement', props.item)"
    >
      <Minus class="w-3.5 h-3.5" :stroke-width="2" />
    </button>

    <span
      :class="[
        'text-center font-bold text-ink tabular-nums',
        props.fullWidth ? 'text-sm min-w-8' : 'text-xs min-w-5',
      ]"
    >
      {{ toPersianDigits(props.quantityInCart) }}
    </span>

    <button
      type="button"
      aria-label="افزایش تعداد"
      :disabled="!canIncrement"
      :class="[
        'inline-flex items-center justify-center rounded-md text-brass hover:bg-brass/15 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed',
        props.fullWidth ? 'size-8' : 'size-7',
      ]"
      @click.stop="emit('increment', props.item)"
    >
      <Plus class="w-3.5 h-3.5" :stroke-width="2" />
    </button>
  </div>

  <BaseButton
    v-else
    :disabled="isOutOfStock"
    :size="props.fullWidth ? 'lg' : props.compact ? 'sm' : 'default'"
    :variant="isOutOfStock ? 'secondary' : 'default'"
    :class="props.fullWidth ? 'w-full' : props.compact ? 'px-3 h-8' : 'px-4 h-9 text-xs'"
    @click.stop="emit('add', props.item)"
  >
    <Plus v-if="!isOutOfStock" class="w-3.5 h-3.5" :stroke-width="2.2" />
    <span>{{ isOutOfStock ? 'ناموجود' : props.compact ? 'افزودن' : 'افزودن به سبد' }}</span>
  </BaseButton>
</template>
