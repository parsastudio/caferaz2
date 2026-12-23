<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next';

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
  <section
    v-if="secondarySections.length > 0"
    class="w-full max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 border-t border-hairline text-right"
    dir="rtl"
  >
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
      <div class="lg:col-span-4 space-y-6">
        <div class="space-y-3">
          <div class="flex items-center gap-3 text-[11px] font-semibold text-brass">
            <span class="w-6 h-px bg-brass/70" aria-hidden="true" />
            <span>سایر بخش‌ها</span>
          </div>
          <h2 class="text-2xl sm:text-3xl font-black text-ink leading-snug">
            قهوه فوری و نوشیدنی‌های آماده
          </h2>
          <p class="text-xs sm:text-sm text-ink-muted leading-7">
            محصولات بسته‌ای و فوری برای همراهی روزانه در خانه، سفر و محل کار. می‌توانید همه را در یک سفارش واحد ثبت کنید.
          </p>
        </div>

        <nav aria-label="مشاهده بخش‌ها" class="divide-y divide-hairline border-y border-hairline">
          <NuxtLink
            v-for="sec in secondarySections"
            :key="sec.id"
            :to="`/${sec.slug}`"
            class="py-3.5 flex items-center justify-between gap-3 text-sm font-semibold text-ink-soft hover:text-brass transition-colors group"
          >
            <div>
              <span class="block">{{ sec.title }}</span>
              <span
                v-if="sec.subtitle"
                class="block text-[11px] font-normal text-ink-muted mt-0.5"
              >
                {{ sec.subtitle }}
              </span>
            </div>
            <ArrowLeft class="w-4 h-4 text-ink-muted group-hover:text-brass group-hover:-translate-x-1 transition-all shrink-0" />
          </NuxtLink>
        </nav>
      </div>

      <div
        v-if="props.featuredItems.length > 0"
        class="lg:col-span-8 divide-y divide-hairline border-t lg:border-t-0 border-hairline"
      >
        <article
          v-for="(item, idx) in props.featuredItems"
          :key="item.id"
          class="py-4 sm:py-5 first:pt-4 lg:first:pt-0 flex items-center justify-between gap-4 sm:gap-6 group"
        >
          <div class="flex items-center gap-3.5 sm:gap-5 min-w-0 flex-1">
            <div class="size-16 sm:size-20 rounded-lg overflow-hidden bg-surface-elevated shrink-0">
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
                class="w-full h-full flex items-center justify-center border border-hairline rounded-lg text-sm font-bold text-brass/80 tabular-nums"
              >
                {{ formatMenuIndex(idx) }}
              </div>
            </div>

            <div class="min-w-0 space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-sm sm:text-base font-bold text-ink leading-snug">
                  {{ item.title }}
                </h3>
                <span
                  v-if="item.badgeText"
                  class="text-[10px] font-semibold text-brass"
                >
                  {{ item.badgeText }}
                </span>
              </div>
              <p class="text-xs text-ink-muted">
                {{ item.unitLabel }}
                <span v-if="item.subtitle" class="hidden sm:inline"> — {{ item.subtitle }}</span>
              </p>
            </div>
          </div>

          <div class="flex items-center gap-3 sm:gap-6 shrink-0">
            <div class="text-left sm:text-right tabular-nums">
              <span class="text-sm sm:text-base font-bold text-ink block leading-none">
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
    </div>
  </section>
</template>
