<script setup lang="ts">
import { ArrowLeft, Sparkles } from 'lucide-vue-next';

interface Props {
  sections: StoreSectionDto[];
  featuredItems: CatalogItemDto[];
  getQuantity: (catalogItemId: string) => number;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  add: [item: CatalogItemDto];
  increment: [item: CatalogItemDto];
  decrement: [item: CatalogItemDto];
}>();

const secondarySections = computed(() =>
  props.sections.filter((s) => s.isActive && s.archetype === 'standard_sku'),
);
</script>

<template>
  <section
    v-if="secondarySections.length > 0"
    class="w-full max-w-7xl mx-auto px-4 py-10 sm:py-14 space-y-6 text-right"
    dir="rtl"
  >
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div>
        <span
          class="text-[10px] bg-gold-500/10 border border-gold-500/20 text-gold-400 px-3 py-1 rounded-full font-black inline-flex items-center gap-1"
        >
          <Sparkles class="w-3 h-3" />
          سایر بخش‌های کافه راز
        </span>
        <h2 class="text-xl md:text-3xl font-black text-stone-100 mt-2.5">
          قهوه فوری و نوشیدنی‌های آماده
        </h2>
      </div>

      <div class="flex flex-wrap gap-2">
        <NuxtLink
          v-for="sec in secondarySections"
          :key="sec.id"
          :to="`/${sec.slug}`"
          class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-stone-900/70 hover:bg-stone-850 border border-stone-800 hover:border-gold-500/40 text-stone-200 transition-all"
        >
          <span>مشاهده {{ sec.title }}</span>
          <ArrowLeft class="w-3.5 h-3.5 text-gold-400" />
        </NuxtLink>
      </div>
    </div>

    <div
      v-if="props.featuredItems.length > 0"
      class="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
    >
      <CatalogItemCard
        v-for="item in props.featuredItems"
        :key="item.id"
        :item="item"
        :quantity-in-cart="props.getQuantity(item.id)"
        @add="emit('add', $event)"
        @increment="emit('increment', $event)"
        @decrement="emit('decrement', $event)"
      />
    </div>
  </section>
</template>
