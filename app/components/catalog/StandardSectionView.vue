<script setup lang="ts">
import { AlertCircle, RotateCcw, ArrowRight } from 'lucide-vue-next';

interface Props {
  slug: 'instant' | 'powders';
}

const props = defineProps<Props>();

const runtimeConfig = useRuntimeConfig();
const { registerCatalogItems, siteContent, shippingConfig } = useSiteData();
const { addStandardSku, getSkuQuantityInCart, updateItemQuantity } = useCart();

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
</script>

<template>
  <div class="min-h-screen bg-background text-foreground py-6 sm:py-10 px-4" dir="rtl">
    <div class="max-w-7xl mx-auto space-y-8">
      <!-- اسکلتون هم‌اندازه (CLS = 0) -->
      <div v-if="status === 'pending' && !data" class="space-y-8">
        <BaseSkeleton class="h-56 sm:h-64 w-full rounded-3xl" />
        <div class="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <BaseSkeleton v-for="i in 4" :key="i" class="h-80 rounded-3xl" />
        </div>
      </div>

      <!-- بخش غیرفعال یا ناموجود -->
      <div
        v-else-if="error?.statusCode === 404"
        class="max-w-lg mx-auto my-16 p-8 bg-stone-900/35 border border-stone-800 rounded-3xl text-center space-y-4"
      >
        <div class="w-14 h-14 rounded-2xl bg-gold-500/10 border border-gold-500/20 text-gold-400 flex items-center justify-center mx-auto">
          <AlertCircle class="w-7 h-7" />
        </div>
        <h1 class="text-lg font-black text-stone-100">
          این بخش در حال حاضر فعال نیست
        </h1>
        <p class="text-xs text-stone-400 leading-relaxed">
          این دسته‌بندی موقتاً غیرفعال شده است. می‌توانید سایر محصولات کافه راز را مشاهده کنید.
        </p>
        <NuxtLink
          to="/"
          class="inline-flex items-center justify-center gap-1.5 bg-gold-500 hover:bg-gold-600 text-stone-950 font-black px-5 py-2.5 rounded-xl text-xs transition-colors"
        >
          <ArrowRight class="w-4 h-4" />
          بازگشت به صفحه اصلی
        </NuxtLink>
      </div>

      <!-- خطای عمومی -->
      <div
        v-else-if="error && !data"
        class="max-w-lg mx-auto my-16 p-8 bg-stone-900/35 border border-stone-800 rounded-3xl text-center space-y-4"
      >
        <AlertCircle class="w-8 h-8 text-red-400 mx-auto" />
        <p class="text-sm font-bold text-stone-200">
          {{ siteContent.error.errorTitle }}
        </p>
        <BaseButton size="sm" @click="refresh()">
          <RotateCcw class="w-4 h-4 ml-1.5" />
          {{ siteContent.error.errorRetryBtn }}
        </BaseButton>
      </div>

      <!-- نمایش بخش -->
      <template v-else-if="data">
        <SectionErrorBoundary>
          <SectionHero :section="data.section" />
        </SectionErrorBoundary>

        <SectionErrorBoundary>
          <CatalogSectionGrid
            :items="data.items"
            :get-quantity="getSkuQuantityInCart"
            @add="(item) => addStandardSku(item, 1)"
            @increment="handleIncrement"
            @decrement="handleDecrement"
          />
        </SectionErrorBoundary>
      </template>
    </div>
  </div>
</template>
