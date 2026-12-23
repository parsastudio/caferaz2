<script setup lang="ts">
interface Props {
  items: CatalogItemDto[];
  viewMode: CatalogViewMode;
  getQuantity: (catalogItemId: string) => number;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  add: [item: CatalogItemDto];
  increment: [item: CatalogItemDto];
  decrement: [item: CatalogItemDto];
  inspect: [item: CatalogItemDto];
}>();

const failedUrls = ref<Record<string, boolean>>({});

function hasImage(item: CatalogItemDto): boolean {
  return Boolean(item.imageUrl) && !failedUrls.value[item.imageUrl!];
}

function markFailed(url: string | null) {
  if (!url) return;
  failedUrls.value = { ...failedUrls.value, [url]: true };
}
</script>

<template>
  <div v-if="props.viewMode === 'ledger'" class="divide-y divide-hairline" dir="rtl">
    <article
      v-for="(item, idx) in props.items"
      :key="item.id"
      class="py-4 sm:py-5 flex items-center gap-4 group cursor-pointer"
      @click="emit('inspect', item)"
    >
      <span class="text-xs font-bold text-brass/80 tabular-nums w-6 shrink-0">
        {{ formatMenuIndex(idx) }}
      </span>

      <div class="min-w-0 flex-1 flex items-baseline gap-3">
        <div class="min-w-0">
          <h3 class="text-sm sm:text-base font-bold text-ink group-hover:text-brass transition-colors inline">
            {{ item.title }}
          </h3>
          <span class="text-xs text-ink-muted mr-2">
            {{ item.unitLabel }}
          </span>
        </div>
        <span
          class="hidden sm:block flex-1 border-b border-dotted border-hairline-strong translate-y-[-3px]"
          aria-hidden="true"
        />
      </div>

      <div class="flex items-center gap-3 sm:gap-5 shrink-0">
        <span class="text-sm sm:text-base font-bold text-ink tabular-nums">
          {{ formatPersianNumber(item.price) }}
          <span class="text-[10px] font-normal text-ink-muted">ت</span>
        </span>
        <CatalogQuantityControl
          :item="item"
          :quantity-in-cart="props.getQuantity(item.id)"
          compact
          @add="emit('add', $event)"
          @increment="emit('increment', $event)"
          @decrement="emit('decrement', $event)"
        />
      </div>
    </article>
  </div>

  <div
    v-else
    class="grid grid-cols-1 lg:grid-cols-2 gap-x-14"
    dir="rtl"
  >
    <article
      v-for="(item, idx) in props.items"
      :key="item.id"
      class="py-7 sm:py-8 border-b border-hairline flex flex-col sm:flex-row gap-5 sm:gap-6 items-start group"
    >
      <div
        class="w-full sm:w-32 sm:h-32 aspect-[16/10] sm:aspect-square rounded-xl overflow-hidden bg-surface-elevated shrink-0 cursor-pointer relative"
        @click="emit('inspect', item)"
      >
        <img
          v-if="hasImage(item)"
          :src="item.imageUrl!"
          :alt="item.title"
          class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          loading="lazy"
          @error="markFailed(item.imageUrl)"
        />
        <div
          v-else
          class="w-full h-full p-4 flex flex-col justify-between border border-hairline rounded-xl"
        >
          <span class="text-lg font-black text-brass/80 tabular-nums">
            {{ formatMenuIndex(idx) }}
          </span>
          <span class="text-[11px] font-medium text-ink-muted leading-snug">
            {{ item.unitLabel }}
          </span>
        </div>

        <span
          v-if="isCatalogItemOutOfStock(item)"
          class="absolute inset-0 bg-canvas/70 flex items-center justify-center text-[11px] font-bold text-destructive"
        >
          ناموجود
        </span>
      </div>

      <div class="flex-1 min-w-0 w-full flex flex-col justify-between gap-3 text-right">
        <div class="space-y-1.5 cursor-pointer" @click="emit('inspect', item)">
          <div class="flex flex-wrap items-center gap-2 text-[11px]">
            <span class="font-bold text-brass tabular-nums">
              {{ formatMenuIndex(idx) }}
            </span>
            <span class="text-ink-muted">{{ item.unitLabel }}</span>
            <template v-if="item.badgeText">
              <span class="w-1 h-1 rounded-full bg-hairline-strong" aria-hidden="true" />
              <span class="text-ink-soft font-semibold">{{ item.badgeText }}</span>
            </template>
          </div>

          <h2 class="text-lg font-bold text-ink group-hover:text-brass transition-colors leading-snug">
            {{ item.title }}
          </h2>

          <p
            v-if="item.subtitle"
            class="text-xs font-medium text-ink-soft leading-relaxed"
          >
            {{ item.subtitle }}
          </p>

          <p
            v-if="item.description"
            class="text-xs text-ink-muted leading-6"
          >
            {{ item.description }}
          </p>
        </div>

        <div class="pt-3 flex items-center justify-between gap-3 border-t border-hairline/60">
          <div class="flex items-baseline gap-1.5">
            <span class="text-base sm:text-lg font-bold text-ink tabular-nums">
              {{ formatPersianNumber(item.price) }}
            </span>
            <span class="text-[11px] text-ink-muted">تومان</span>
          </div>

          <CatalogQuantityControl
            :item="item"
            :quantity-in-cart="props.getQuantity(item.id)"
            compact
            @add="emit('add', $event)"
            @increment="emit('increment', $event)"
            @decrement="emit('decrement', $event)"
          />
        </div>
      </div>
    </article>
  </div>
</template>
