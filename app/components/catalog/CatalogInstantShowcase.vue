<script setup lang="ts">
import {
  X,
  Info,
  Image as ImageIcon,
} from 'lucide-vue-next';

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
const selectedVariantByGroup = ref<Record<string, string>>({});
const activePanelGroupKey = ref<string | null>(null);

const groupedProducts = computed(() => groupCatalogItemsByVariant(props.items));

watch(
  groupedProducts,
  (groups) => {
    const next: Record<string, string> = { ...selectedVariantByGroup.value };
    for (const g of groups) {
      if (!next[g.groupKey] || !g.variants.some((v) => v.id === next[g.groupKey])) {
        next[g.groupKey] = g.variants[0]!.id;
      }
    }
    selectedVariantByGroup.value = next;
  },
  { immediate: true },
);

const activePanelGroup = computed(
  () =>
    groupedProducts.value.find((g) => g.groupKey === activePanelGroupKey.value) ??
    null,
);

function getActiveVariant(group: GroupedCatalogProduct): CatalogItemDto {
  const chosenId = selectedVariantByGroup.value[group.groupKey];
  return (
    group.variants.find((v) => v.id === chosenId) ?? group.variants[0]!
  );
}

function selectVariant(groupKey: string, variantId: string) {
  selectedVariantByGroup.value = {
    ...selectedVariantByGroup.value,
    [groupKey]: variantId,
  };
}

function openProductPanel(group: GroupedCatalogProduct) {
  activePanelGroupKey.value = group.groupKey;
}

function hasImage(url: string | null | undefined): boolean {
  return Boolean(url) && !failedUrls.value[url!];
}

function markFailed(url: string | null | undefined) {
  if (!url) return;
  failedUrls.value = { ...failedUrls.value, [url]: true };
}

function formatCompactUnitLabel(label: string): string {
  const grams = parseUnitWeightGrams(label);
  if (grams < Number.MAX_SAFE_INTEGER) {
    if (grams >= 1000 && grams % 1000 === 0) {
      return `${toPersianDigits(grams / 1000)} کیلو`;
    }
    return `${toPersianDigits(grams)} گرم`;
  }
  return label;
}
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
            v-if="hasImage(item.imageUrl)"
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

  <div v-else class="space-y-4" dir="rtl">
    <p class="text-xs text-ink-muted">
      روی هر محصول کلیک کنید تا ویژگی‌ها و توضیحات کامل در پنجره کنار نمایش داده شود.
    </p>

    <div
      :class="[
        'grid grid-cols-1 gap-6 items-start',
        activePanelGroup ? 'lg:grid-cols-12' : '',
      ]"
    >
      <div
        :class="[
          'min-w-0',
          activePanelGroup ? 'lg:col-span-8' : 'w-full',
        ]"
      >
        <div
          class="flex flex-nowrap overflow-x-auto snap-x snap-mandatory gap-4 px-0.5 pt-0.5 pb-4 scroll-smooth"
        >
          <article
            v-for="group in groupedProducts"
            :key="group.groupKey"
            :class="[
              'shrink-0 snap-start rounded-xl border p-3.5 sm:p-4 flex flex-col justify-between gap-4 transition-colors cursor-pointer',
              activePanelGroup
                ? 'w-[80%] min-w-[260px] sm:w-[48%] lg:w-[47.5%]'
                : 'w-[80%] min-w-[260px] sm:w-[46%] md:w-[32%]',
              activePanelGroupKey === group.groupKey
                ? 'border-brass bg-brass/5'
                : 'border-hairline bg-surface hover:border-hairline-strong',
            ]"
            @click="openProductPanel(group)"
          >
            <div class="space-y-3">
              <div class="relative aspect-[4/3] overflow-hidden rounded-lg bg-surface-elevated">
                <img
                  v-if="hasImage(getActiveVariant(group).imageUrl || group.imageUrl)"
                  :src="(getActiveVariant(group).imageUrl || group.imageUrl)!"
                  :alt="group.title"
                  class="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                  loading="lazy"
                  @error="markFailed(getActiveVariant(group).imageUrl || group.imageUrl)"
                />
                <div
                  v-else
                  class="w-full h-full flex items-center justify-center text-ink-muted/30"
                  aria-hidden="true"
                >
                  <ImageIcon class="w-8 h-8" :stroke-width="1.25" />
                </div>

                <span
                  v-if="group.badgeText"
                  class="absolute top-2.5 right-2.5 bg-canvas/85 backdrop-blur-xs border border-brass/35 text-brass text-[10px] font-bold px-2 py-0.5 rounded-md"
                >
                  {{ group.badgeText }}
                </span>

                <span
                  class="absolute bottom-2.5 left-2.5 bg-canvas/80 backdrop-blur-xs border border-hairline text-ink-soft text-[10px] font-semibold px-2 py-0.5 rounded-md inline-flex items-center gap-1"
                >
                  <Info class="w-3 h-3 text-brass" />
                  <span>ویژگی‌ها</span>
                </span>
              </div>

              <div class="space-y-1 text-right">
                <h3 class="text-sm sm:text-base font-bold text-ink leading-snug line-clamp-1">
                  {{ group.title }}
                </h3>
                <p class="text-[11px] text-ink-muted leading-5 line-clamp-2">
                  {{ group.subtitle || group.description }}
                </p>
              </div>
            </div>

            <div class="space-y-3 pt-2.5 border-t border-hairline/70" @click.stop>
              <div class="flex items-center justify-between text-[10px] text-ink-muted">
                <span>{{ group.variants.length > 1 ? 'انتخاب وزن بسته:' : 'بسته‌بندی:' }}</span>
                <span
                  v-if="group.variants.length > 1"
                  class="tabular-nums text-ink-muted/80"
                >
                  {{ toPersianDigits(group.variants.length) }} وزن
                </span>
              </div>

              <div
                v-if="group.variants.length === 1"
                class="rounded-lg border border-brass/50 bg-brass/10 px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <span class="font-bold text-ink">
                  {{ group.variants[0]!.unitLabel }}
                </span>
                <span class="font-bold text-brass tabular-nums">
                  {{
                    isCatalogItemOutOfStock(group.variants[0]!)
                      ? 'ناموجود'
                      : `${formatPersianNumber(group.variants[0]!.price)} ت`
                  }}
                </span>
              </div>

              <div
                v-else
                :class="[
                  'grid gap-1.5',
                  group.variants.length >= 3 ? 'grid-cols-3' : 'grid-cols-2',
                ]"
              >
                <button
                  v-for="variant in group.variants"
                  :key="variant.id"
                  type="button"
                  :aria-pressed="getActiveVariant(group).id === variant.id"
                  :class="[
                    'relative min-w-0 rounded-lg border px-1 py-2 text-center transition-colors cursor-pointer flex flex-col items-center gap-0.5',
                    getActiveVariant(group).id === variant.id
                      ? 'border-brass bg-brass/12 text-ink'
                      : 'border-hairline bg-surface-sunken text-ink-muted hover:border-hairline-strong hover:text-ink-soft',
                  ]"
                  @click="selectVariant(group.groupKey, variant.id)"
                >
                  <span
                    v-if="props.getQuantity(variant.id) > 0"
                    class="absolute -top-1.5 -left-1.5 min-w-4 h-4 px-1 rounded-full bg-brass text-primary-foreground text-[9px] font-black flex items-center justify-center tabular-nums"
                  >
                    {{ toPersianDigits(props.getQuantity(variant.id)) }}
                  </span>
                  <span class="text-[10.5px] font-bold leading-tight whitespace-nowrap">
                    {{ formatCompactUnitLabel(variant.unitLabel) }}
                  </span>
                  <span
                    :class="[
                      'text-[9.5px] sm:text-[10px] leading-tight tabular-nums whitespace-nowrap',
                      isCatalogItemOutOfStock(variant)
                        ? 'text-destructive font-semibold'
                        : getActiveVariant(group).id === variant.id
                          ? 'text-brass font-bold'
                          : 'text-ink-muted',
                    ]"
                  >
                    {{
                      isCatalogItemOutOfStock(variant)
                        ? 'ناموجود'
                        : formatPersianNumber(variant.price)
                    }}
                  </span>
                </button>
              </div>

              <div class="flex items-center justify-between gap-2">
                <div class="text-right min-w-0">
                  <span class="text-sm font-black text-ink tabular-nums">
                    {{ formatPersianNumber(getActiveVariant(group).price) }}
                  </span>
                  <span class="text-[10px] text-ink-muted mr-0.5">تومان</span>
                </div>

                <CatalogQuantityControl
                  :item="getActiveVariant(group)"
                  :quantity-in-cart="props.getQuantity(getActiveVariant(group).id)"
                  compact
                  @add="emit('add', $event)"
                  @increment="emit('increment', $event)"
                  @decrement="emit('decrement', $event)"
                />
              </div>
            </div>
          </article>
        </div>
      </div>

      <Transition name="fade">
        <aside
          v-if="activePanelGroup"
          class="hidden lg:block lg:col-span-4 lg:sticky lg:top-24 rounded-xl border border-hairline-strong bg-surface p-5 space-y-4 shadow-lg shadow-black/25 text-right"
        >
          <div class="flex items-start justify-between gap-2 border-b border-hairline pb-3">
            <div class="space-y-1">
              <span class="text-[10px] font-semibold text-brass block">
                مشخصات و توضیحات محصول
              </span>
              <h3 class="text-base font-black text-ink leading-snug">
                {{ activePanelGroup.title }}
              </h3>
            </div>
            <button
              type="button"
              aria-label="بستن پنجره توضیحات"
              class="size-7 rounded-md text-ink-muted hover:text-ink hover:bg-surface-elevated inline-flex items-center justify-center cursor-pointer"
              @click="activePanelGroupKey = null"
            >
              <X class="w-4 h-4" />
            </button>
          </div>

          <div
            v-if="hasImage(getActiveVariant(activePanelGroup).imageUrl || activePanelGroup.imageUrl)"
            class="aspect-[16/10] rounded-lg overflow-hidden bg-surface-elevated"
          >
            <img
              :src="(getActiveVariant(activePanelGroup).imageUrl || activePanelGroup.imageUrl)!"
              :alt="activePanelGroup.title"
              class="w-full h-full object-cover"
            />
          </div>

          <p
            v-if="getActiveVariant(activePanelGroup).subtitle || activePanelGroup.subtitle"
            class="text-xs font-semibold text-ink-soft leading-6"
          >
            {{ getActiveVariant(activePanelGroup).subtitle || activePanelGroup.subtitle }}
          </p>

          <p
            v-if="getActiveVariant(activePanelGroup).description || activePanelGroup.description"
            class="text-xs text-ink-muted leading-7"
          >
            {{ getActiveVariant(activePanelGroup).description || activePanelGroup.description }}
          </p>

          <div class="pt-3 border-t border-hairline space-y-3">
            <div v-if="activePanelGroup.variants.length > 1" class="space-y-2">
              <span class="text-[11px] text-ink-muted block">انتخاب وزن بسته:</span>
              <div
                :class="[
                  'grid gap-1.5',
                  activePanelGroup.variants.length >= 3 ? 'grid-cols-3' : 'grid-cols-2',
                ]"
              >
                <button
                  v-for="variant in activePanelGroup.variants"
                  :key="variant.id"
                  type="button"
                  :aria-pressed="getActiveVariant(activePanelGroup).id === variant.id"
                  :class="[
                    'min-w-0 rounded-lg border px-1 py-2 text-center transition-colors cursor-pointer flex flex-col items-center gap-0.5',
                    getActiveVariant(activePanelGroup).id === variant.id
                      ? 'border-brass bg-brass/12 text-ink'
                      : 'border-hairline bg-surface-sunken text-ink-muted hover:border-hairline-strong',
                  ]"
                  @click="selectVariant(activePanelGroup.groupKey, variant.id)"
                >
                  <span class="text-[10.5px] font-bold whitespace-nowrap">
                    {{ formatCompactUnitLabel(variant.unitLabel) }}
                  </span>
                  <span class="text-[9.5px] tabular-nums text-brass whitespace-nowrap">
                    {{
                      isCatalogItemOutOfStock(variant)
                        ? 'ناموجود'
                        : formatPersianNumber(variant.price)
                    }}
                  </span>
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between text-xs">
              <span class="text-ink-muted">بسته انتخاب‌شده:</span>
              <span class="font-bold text-ink">
                {{ getActiveVariant(activePanelGroup).unitLabel }}
              </span>
            </div>
            <div class="flex items-center justify-between text-xs">
              <span class="text-ink-muted">وضعیت موجودی:</span>
              <span
                :class="[
                  'font-semibold',
                  isCatalogItemOutOfStock(getActiveVariant(activePanelGroup))
                    ? 'text-destructive'
                    : 'text-emerald-400',
                ]"
              >
                {{ getCatalogItemStockLabel(getActiveVariant(activePanelGroup)) }}
              </span>
            </div>
            <div class="flex items-center justify-between gap-3 pt-2">
              <span class="text-base font-black text-ink tabular-nums">
                {{ formatPersianNumber(getActiveVariant(activePanelGroup).price) }}
                <span class="text-[11px] font-normal text-ink-muted">تومان</span>
              </span>
              <CatalogQuantityControl
                :item="getActiveVariant(activePanelGroup)"
                :quantity-in-cart="props.getQuantity(getActiveVariant(activePanelGroup).id)"
                @add="emit('add', $event)"
                @increment="emit('increment', $event)"
                @decrement="emit('decrement', $event)"
              />
            </div>
          </div>
        </aside>
      </Transition>
    </div>

    <Teleport to="body">
      <Transition name="modal-fade">
        <div
          v-if="activePanelGroup"
          class="lg:hidden fixed inset-0 z-50 flex items-end justify-center"
          dir="rtl"
        >
          <div
            class="fixed inset-0 bg-black/65 backdrop-blur-xs"
            @click="activePanelGroupKey = null"
          />
          <div class="relative z-10 w-full rounded-t-2xl bg-surface border-t border-hairline-strong p-5 space-y-4 max-h-[82dvh] overflow-y-auto text-right">
            <div class="flex items-start justify-between gap-3">
              <div>
                <span class="text-[10px] font-semibold text-brass block">
                  مشخصات محصول
                </span>
                <h3 class="text-base font-black text-ink mt-0.5">
                  {{ activePanelGroup.title }}
                </h3>
              </div>
              <button
                type="button"
                aria-label="بستن"
                class="size-8 rounded-md text-ink-muted hover:text-ink inline-flex items-center justify-center"
                @click="activePanelGroupKey = null"
              >
                <X class="w-4 h-4" />
              </button>
            </div>

            <p
              v-if="getActiveVariant(activePanelGroup).subtitle || activePanelGroup.subtitle"
              class="text-xs font-semibold text-ink-soft"
            >
              {{ getActiveVariant(activePanelGroup).subtitle || activePanelGroup.subtitle }}
            </p>
            <p
              v-if="getActiveVariant(activePanelGroup).description || activePanelGroup.description"
              class="text-xs text-ink-muted leading-7"
            >
              {{ getActiveVariant(activePanelGroup).description || activePanelGroup.description }}
            </p>

            <div v-if="activePanelGroup.variants.length > 1" class="space-y-2 pt-2 border-t border-hairline">
              <span class="text-[11px] text-ink-muted block">انتخاب وزن بسته:</span>
              <div
                :class="[
                  'grid gap-1.5',
                  activePanelGroup.variants.length >= 3 ? 'grid-cols-3' : 'grid-cols-2',
                ]"
              >
                <button
                  v-for="variant in activePanelGroup.variants"
                  :key="variant.id"
                  type="button"
                  :aria-pressed="getActiveVariant(activePanelGroup).id === variant.id"
                  :class="[
                    'min-w-0 rounded-lg border px-1 py-2 text-center transition-colors cursor-pointer flex flex-col items-center gap-0.5',
                    getActiveVariant(activePanelGroup).id === variant.id
                      ? 'border-brass bg-brass/12 text-ink'
                      : 'border-hairline bg-surface-sunken text-ink-muted',
                  ]"
                  @click="selectVariant(activePanelGroup.groupKey, variant.id)"
                >
                  <span class="text-[10.5px] font-bold whitespace-nowrap">
                    {{ formatCompactUnitLabel(variant.unitLabel) }}
                  </span>
                  <span class="text-[9.5px] tabular-nums text-brass whitespace-nowrap">
                    {{
                      isCatalogItemOutOfStock(variant)
                        ? 'ناموجود'
                        : formatPersianNumber(variant.price)
                    }}
                  </span>
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between gap-3 pt-3 border-t border-hairline">
              <div>
                <span class="text-[11px] text-ink-muted block">
                  {{ getActiveVariant(activePanelGroup).unitLabel }}
                </span>
                <span class="text-base font-black text-ink tabular-nums">
                  {{ formatPersianNumber(getActiveVariant(activePanelGroup).price) }} تومان
                </span>
              </div>
              <CatalogQuantityControl
                :item="getActiveVariant(activePanelGroup)"
                :quantity-in-cart="props.getQuantity(getActiveVariant(activePanelGroup).id)"
                @add="emit('add', $event)"
                @increment="emit('increment', $event)"
                @decrement="emit('decrement', $event)"
              />
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
