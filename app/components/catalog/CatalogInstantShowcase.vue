<script setup lang="ts">
import { ArrowLeft, Image as ImageIcon } from 'lucide-vue-next';

interface Props {
  items: CatalogItemDto[];
  viewMode: CatalogViewMode;
  isFiltered: boolean;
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

const split = computed(() =>
  splitInstantSpotlight(
    props.items,
    !props.isFiltered && props.viewMode === 'gallery',
  ),
);
</script>

<template>
  <div v-if="props.viewMode === 'ledger'" class="divide-y divide-hairline" dir="rtl">
    <article
      v-for="(item, idx) in props.items"
      :key="item.id"
      class="py-4 sm:py-5 flex items-center justify-between gap-4 sm:gap-6 group cursor-pointer"
      @click="emit('inspect', item)"
    >
      <div class="flex items-center gap-3.5 sm:gap-5 min-w-0 flex-1">
        <span class="hidden sm:inline-block text-[11px] font-semibold text-ink-muted/70 tabular-nums w-6 shrink-0">
          {{ formatMenuIndex(idx) }}
        </span>

        <div class="size-16 sm:size-20 rounded-lg overflow-hidden bg-surface shrink-0">
          <img
            v-if="hasImage(item)"
            :src="item.imageUrl!"
            :alt="item.title"
            class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            @error="markFailed(item.imageUrl)"
          />
          <div
            v-else
            class="w-full h-full flex items-center justify-center border border-hairline rounded-lg text-ink-muted/35"
            aria-hidden="true"
          >
            <ImageIcon class="w-5 h-5" :stroke-width="1.4" />
          </div>
        </div>

        <div class="min-w-0 space-y-1 text-right">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="text-sm sm:text-base font-bold text-ink group-hover:text-brass transition-colors truncate">
              {{ item.title }}
            </h3>
            <span
              v-if="item.badgeText"
              class="text-[10px] font-semibold text-brass border border-brass/30 px-1.5 py-0.5 rounded-sm"
            >
              {{ item.badgeText }}
            </span>
          </div>
          <p class="text-xs text-ink-muted truncate">
            {{ item.unitLabel }}
            <span v-if="item.subtitle"> — {{ item.subtitle }}</span>
          </p>
        </div>
      </div>

      <div class="flex items-center gap-3 sm:gap-6 shrink-0">
        <div class="text-left sm:text-right">
          <span class="text-sm sm:text-base font-bold text-ink tabular-nums block leading-none">
            {{ formatPersianNumber(item.price) }}
          </span>
          <span class="text-[10px] text-ink-muted mt-1 block">تومان</span>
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
    </article>
  </div>

  <div v-else class="space-y-14 sm:space-y-16" dir="rtl">
    <article
      v-if="split.spotlight"
      :class="[
        'grid grid-cols-1 gap-7 lg:gap-12 items-center pb-12 sm:pb-14 border-b border-hairline group',
        hasImage(split.spotlight) ? 'lg:grid-cols-12' : 'max-w-3xl',
      ]"
    >
      <div
        v-if="hasImage(split.spotlight)"
        class="lg:col-span-6 overflow-hidden rounded-xl bg-surface aspect-square sm:aspect-[4/3] cursor-pointer"
        @click="emit('inspect', split.spotlight)"
      >
        <img
          :src="split.spotlight.imageUrl!"
          :alt="split.spotlight.title"
          class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          loading="eager"
          @error="markFailed(split.spotlight.imageUrl)"
        />
      </div>

      <div :class="['space-y-5 text-right', hasImage(split.spotlight) ? 'lg:col-span-6' : '']">
        <div class="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
          <span class="text-brass">منتخب روزانه</span>
          <span class="w-1 h-1 rounded-full bg-hairline-strong" aria-hidden="true" />
          <span class="text-ink-muted">{{ split.spotlight.unitLabel }}</span>
          <template v-if="split.spotlight.badgeText">
            <span class="w-1 h-1 rounded-full bg-hairline-strong" aria-hidden="true" />
            <span class="text-ink-soft">{{ split.spotlight.badgeText }}</span>
          </template>
        </div>

        <button
          type="button"
          class="text-right cursor-pointer group/title"
          @click="emit('inspect', split.spotlight)"
        >
          <h2 class="text-2xl sm:text-3xl font-black text-ink group-hover/title:text-brass transition-colors leading-snug">
            {{ split.spotlight.title }}
          </h2>
        </button>

        <p
          v-if="split.spotlight.subtitle"
          class="text-sm text-ink-soft font-medium leading-relaxed"
        >
          {{ split.spotlight.subtitle }}
        </p>

        <p
          v-if="split.spotlight.description"
          class="text-xs sm:text-sm text-ink-muted leading-7 max-w-xl"
        >
          {{ split.spotlight.description }}
        </p>

        <div class="pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-4">
          <div class="space-y-1">
            <div class="text-2xl font-black text-ink tabular-nums">
              {{ formatPersianNumber(split.spotlight.price) }}
              <span class="text-xs font-medium text-ink-muted mr-1">تومان</span>
            </div>
            <span
              :class="[
                'text-[11px] font-medium block',
                isCatalogItemOutOfStock(split.spotlight)
                  ? 'text-destructive'
                  : 'text-emerald-400',
              ]"
            >
              {{ getCatalogItemStockLabel(split.spotlight) }}
            </span>
          </div>

          <div class="flex items-center gap-3">
            <button
              type="button"
              class="text-xs font-semibold text-ink-muted hover:text-ink inline-flex items-center gap-1 transition-colors cursor-pointer"
              @click="emit('inspect', split.spotlight)"
            >
              <span>جزئیات</span>
              <ArrowLeft class="w-3.5 h-3.5" />
            </button>
            <CatalogQuantityControl
              :item="split.spotlight"
              :quantity-in-cart="props.getQuantity(split.spotlight.id)"
              @add="emit('add', $event)"
              @increment="emit('increment', $event)"
              @decrement="emit('decrement', $event)"
            />
          </div>
        </div>
      </div>
    </article>

    <div
      v-if="split.rest.length > 0"
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12"
    >
      <article
        v-for="item in split.rest"
        :key="item.id"
        class="flex flex-col justify-between group"
      >
        <div
          class="space-y-4 cursor-pointer"
          @click="emit('inspect', item)"
        >
          <div class="relative aspect-square overflow-hidden rounded-xl bg-surface">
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
              class="w-full h-full flex items-center justify-center border border-hairline rounded-xl text-ink-muted/30"
              aria-hidden="true"
            >
              <ImageIcon class="w-8 h-8" :stroke-width="1.25" />
            </div>

            <span
              v-if="isCatalogItemOutOfStock(item)"
              class="absolute inset-0 bg-canvas/70 flex items-center justify-center text-xs font-bold text-destructive"
            >
              ناموجود
            </span>
          </div>

          <div class="space-y-1.5 text-right">
            <div class="flex items-center justify-between gap-2 text-[11px]">
              <span class="text-ink-muted font-medium">{{ item.unitLabel }}</span>
              <span
                v-if="item.badgeText"
                class="text-brass font-semibold"
              >
                {{ item.badgeText }}
              </span>
            </div>
            <h3 class="text-base font-bold text-ink group-hover:text-brass transition-colors leading-snug">
              {{ item.title }}
            </h3>
            <p class="text-xs text-ink-muted leading-6">
              {{ item.subtitle || item.description }}
            </p>
          </div>
        </div>

        <div class="mt-5 pt-3.5 border-t border-hairline flex items-center justify-between gap-3">
          <div class="text-right">
            <span class="text-base font-bold text-ink tabular-nums">
              {{ formatPersianNumber(item.price) }}
            </span>
            <span class="text-[11px] text-ink-muted mr-1">تومان</span>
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
      </article>
    </div>
  </div>
</template>
