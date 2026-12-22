<script setup lang="ts">
import { Package } from 'lucide-vue-next';

interface Props {
  items: CatalogItemDto[];
  getQuantity: (catalogItemId: string) => number;
}

defineProps<Props>();

const emit = defineEmits<{
  add: [item: CatalogItemDto];
  increment: [item: CatalogItemDto];
  decrement: [item: CatalogItemDto];
}>();
</script>

<template>
  <div
    v-if="items.length === 0"
    class="text-center py-16 border border-dashed border-stone-800 bg-stone-900/20 rounded-3xl space-y-3"
  >
    <Package class="w-10 h-10 text-stone-600 mx-auto" :stroke-width="1.5" />
    <p class="text-sm font-bold text-stone-300">
      فعلاً محصولی در این بخش ثبت نشده است.
    </p>
  </div>

  <div
    v-else
    class="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5"
  >
    <CatalogItemCard
      v-for="item in items"
      :key="item.id"
      :item="item"
      :quantity-in-cart="getQuantity(item.id)"
      @add="emit('add', $event)"
      @increment="emit('increment', $event)"
      @decrement="emit('decrement', $event)"
    />
  </div>
</template>
