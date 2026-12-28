<script setup lang="ts">
import { AlertCircle, RotateCcw, ArrowRight } from 'lucide-vue-next';

interface Props {
  slug: 'instant' | 'powders';
}

const props = defineProps<Props>();

const runtimeConfig = useRuntimeConfig();
const { registerCatalogItems, siteContent, shippingConfig } = useSiteData();
const { addStandardSku, getSkuQuantityInCart, updateItemQuantity, openDrawer } =
  useCart();

const { data, status, error, refresh } = await useFetch<{
  section: StoreSectionDto;
  items: CatalogItemDto[];
  shipping: ShippingConfig;
}>(`/api/sections/${props.slug}`, {
  key: `section-page-${props.slug}`,
});

watch(
  data,
  (val) => {
    if (val?.items) {
      registerCatalogItems(val.items);
    }
    if (val?.shipping) {
      shippingConfig.value = val.shipping;
    }
  },
  { immediate: true },
);

const selectedBadge = ref<string | null>(null);
const inStockOnly = ref(false);
const sortBy = ref<CatalogSortOption>('recommended');
const viewMode = ref<CatalogViewMode>('gallery');
const inspectedItemId = ref<string | null>(null);

const showToolbar = computed(
  () => props.slug !== 'instant' && (data.value?.items.length ?? 0) > 6,
);

const availableBadges = computed(() =>
  extractCatalogBadges(data.value?.items ?? []),
);

const filteredItems = computed(() =>
  filterAndSortCatalogItems(
    data.value?.items ?? [],
    showToolbar.value
      ? {
          badge: selectedBadge.value,
          inStockOnly: inStockOnly.value,
          sortBy: sortBy.value,
        }
      : {
          badge: null,
          inStockOnly: false,
          sortBy: 'recommended',
        },
  ),
);

const isFiltered = computed(
  () =>
    showToolbar.value && (selectedBadge.value !== null || inStockOnly.value),
);

const availableCount = computed(
  () =>
    (data.value?.items ?? []).filter((item) => !isCatalogItemOutOfStock(item))
      .length,
);

const inspectedItem = computed(
  () =>
    (data.value?.items ?? []).find((item) => item.id === inspectedItemId.value) ??
    null,
);

function resetFilters() {
  selectedBadge.value = null;
  inStockOnly.value = false;
  sortBy.value = 'recommended';
}

const siteBaseUrl = computed(() =>
  (runtimeConfig.public.siteUrl || 'https://caferaz.ir').replace(/\/+$/, ''),
);

const jsonLdString = computed(() => {
  if (!data.value?.section) return '';
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: data.value.section.title,
    description: data.value.section.description,
    itemListElement: data.value.items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'Product',
        name: item.title,
        description: item.description || item.subtitle,
        image: item.imageUrl
          ? item.imageUrl.startsWith('http')
            ? item.imageUrl
            : `${siteBaseUrl.value}${item.imageUrl}`
          : undefined,
        offers: {
          '@type': 'Offer',
          priceCurrency: 'IRR',
          price: item.price * 10,
          availability:
            !item.trackStock || item.stockCount > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
        },
      },
    })),
  }).replace(/</g, '\\u003c');
});

useSeoMeta({
  title: () =>
    data.value?.section
      ? `${data.value.section.title} | ${siteContent.value.layout.brandName}`
      : `${siteContent.value.layout.brandName}`,
  description: () =>
    data.value?.section?.description || siteContent.value.layout.brandSubtitle,
  ogTitle: () => data.value?.section?.title || siteContent.value.layout.brandName,
  ogDescription: () =>
    data.value?.section?.description || siteContent.value.layout.brandSubtitle,
  ogType: 'website',
});

useHead({
  link: computed(() => [
    { rel: 'canonical', href: `${siteBaseUrl.value}/${props.slug}` },
  ]),
  script: computed(() =>
    jsonLdString.value
      ? [{ type: 'application/ld+json', innerHTML: jsonLdString.value }]
      : [],
  ),
});

function handleIncrement(item: CatalogItemDto) {
  addStandardSku(item, 1);
}

function handleDecrement(item: CatalogItemDto) {
  const current = getSkuQuantityInCart(item.id);
  updateItemQuantity(`sku:${item.id}`, current - 1);
}

function handleOpenCartFromDrawer() {
  inspectedItemId.value = null;
  openDrawer();
}
</script>

<template>
  <div class="min-h-screen bg-canvas text-ink py-8 sm:py-12 px-4 sm:px-6" dir="rtl">
    <div class="max-w-7xl mx-auto">
      <CatalogSectionSkeleton
        v-if="status === 'pending' && !data"
        :variant="props.slug"
      />

      <div
        v-else-if="error?.statusCode === 404"
        class="max-w-md mx-auto my-24 text-center space-y-5 border-y border-hairline py-12"
      >
        <AlertCircle class="w-7 h-7 text-brass mx-auto" :stroke-width="1.5" />
        <h1 class="text-xl font-black text-ink">
          این بخش در حال حاضر فعال نیست
        </h1>
        <p class="text-xs text-ink-muted leading-7">
          این دسته‌بندی موقتاً غیرفعال شده است. می‌توانید سایر محصولات کافه راز را مشاهده کنید.
        </p>
        <NuxtLink
          to="/"
          class="inline-flex items-center justify-center gap-1.5 bg-brass hover:bg-brass-hover text-primary-foreground font-bold px-5 h-10 rounded-lg text-xs transition-colors"
        >
          <ArrowRight class="w-4 h-4" />
          بازگشت به صفحه اصلی
        </NuxtLink>
      </div>

      <div
        v-else-if="error && !data"
        class="max-w-md mx-auto my-24 text-center space-y-5 border-y border-hairline py-12"
      >
        <AlertCircle class="w-7 h-7 text-destructive mx-auto" :stroke-width="1.5" />
        <p class="text-sm font-bold text-ink">
          {{ siteContent.error.errorTitle }}
        </p>
        <BaseButton size="sm" @click="refresh()">
          <RotateCcw class="w-3.5 h-3.5 ml-1" />
          {{ siteContent.error.errorRetryBtn }}
        </BaseButton>
      </div>

      <template v-else-if="data">
        <SectionErrorBoundary wrapper-class="my-0">
          <CatalogMasthead
            :section="data.section"
            :variant="props.slug"
            :total-items="data.items.length"
            :available-items="availableCount"
            :shipping="data.shipping"
          />
        </SectionErrorBoundary>

        <template v-if="data.items.length === 0">
          <div class="py-24 text-center border-b border-hairline space-y-2">
            <p class="text-sm font-bold text-ink-soft">
              در حال حاضر محصولی در این بخش ثبت نشده است.
            </p>
            <p class="text-xs text-ink-muted">
              به زودی اقلام جدید اضافه می‌شوند.
            </p>
          </div>
        </template>

        <template v-else>
          <CatalogToolbar
            v-if="showToolbar"
            v-model:selected-badge="selectedBadge"
            v-model:in-stock-only="inStockOnly"
            v-model:sort-by="sortBy"
            v-model:view-mode="viewMode"
            :badges="availableBadges"
            :total-count="data.items.length"
            :filtered-count="filteredItems.length"
          />

          <SectionErrorBoundary wrapper-class="my-8">
            <div
              v-if="filteredItems.length === 0"
              class="py-20 text-center space-y-4 border-b border-hairline"
            >
              <p class="text-sm font-bold text-ink-soft">
                محصولی مطابق فیلتر انتخاب‌شده پیدا نشد.
              </p>
              <BaseButton size="sm" variant="outline" @click="resetFilters">
                نمایش همه محصولات
              </BaseButton>
            </div>

            <div v-else class="pt-8 sm:pt-10 pb-10">
              <CatalogInstantShowcase
                v-if="props.slug === 'instant'"
                :items="filteredItems"
                :view-mode="viewMode"
                :is-filtered="isFiltered"
                :get-quantity="getSkuQuantityInCart"
                @add="(item) => addStandardSku(item, 1)"
                @increment="handleIncrement"
                @decrement="handleDecrement"
                @inspect="(item) => (inspectedItemId = item.id)"
              />

              <CatalogPowdersMenu
                v-else
                :items="filteredItems"
                :view-mode="viewMode"
                :get-quantity="getSkuQuantityInCart"
                @add="(item) => addStandardSku(item, 1)"
                @increment="handleIncrement"
                @decrement="handleDecrement"
                @inspect="(item) => (inspectedItemId = item.id)"
              />
            </div>
          </SectionErrorBoundary>
        </template>

        <CatalogItemDrawer
          :item="inspectedItem"
          :section-title="data.section.title"
          :quantity-in-cart="inspectedItem ? getSkuQuantityInCart(inspectedItem.id) : 0"
          @close="inspectedItemId = null"
          @add="(item) => addStandardSku(item, 1)"
          @increment="handleIncrement"
          @decrement="handleDecrement"
          @open-cart="handleOpenCartFromDrawer"
        />
      </template>
    </div>
  </div>
</template>
