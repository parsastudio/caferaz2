<script setup lang="ts">
import { Flame, AlertCircle, RotateCcw } from 'lucide-vue-next';

const runtimeConfig = useRuntimeConfig();
const { currentUser, setAuthStatus } = useAuthState();
const {
  siteContent,
  faqs,
  mainProduct,
  activeSections,
  espressoConfig,
  featuredItems,
  activeCoupons,
  comments,
  serverTodayStr,
  hydrateFromBootstrap,
  addOptimisticComment,
  replaceOptimisticComment,
  removeOptimisticComment,
} = useSiteData();
const {
  addStandardSku,
  getSkuQuantityInCart,
  updateItemQuantity,
} = useCart();

const { data, status, error, refresh } = await useFetch<BootstrapPayload>(
  '/api/bootstrap',
  {
    key: 'caferaz-home-bootstrap',
  },
);

watch(
  data,
  (newVal) => {
    if (newVal) {
      hydrateFromBootstrap(newVal);
      setAuthStatus(newVal.authStatus);
    }
  },
  { immediate: true },
);

const {
  availableWeights,
  availableBlends,
  availableGrinds,
  allowCustomWeight,
  minCustomWeightGrams,
  maxCustomWeightGrams,
  selectedWeight,
  isCustomWeight,
  customWeightVal,
  selectedBlend,
  selectedGrind,
  quantity,
  blendProfile,
  priceMetrics,
  remainingStockCount,
  isOutOfStock,
  roastInfo,
  selectPresetWeight,
  enableCustomWeight,
  updateCustomWeight,
  normalizeCustomWeightOnBlur,
  addSelectionToCart,
} = useCoffeeCustomizer(
  mainProduct,
  espressoConfig,
  activeCoupons,
  serverTodayStr,
);

const espressoCoverImage = computed(
  () =>
    activeSections.value.find((s) => s.slug === 'espresso')?.coverImageUrl ??
    '/landing-page-main-pic.webp',
);

function handleIncrementFeatured(item: CatalogItemDto) {
  addStandardSku(item, 1);
}

function handleDecrementFeatured(item: CatalogItemDto) {
  const current = getSkuQuantityInCart(item.id);
  updateItemQuantity(`sku:${item.id}`, current - 1);
}

const isCommentModalOpen = ref(false);
const replyParentId = ref<string | null>(null);
const isSubmittingComment = ref(false);
const commentSubmitError = ref<string | null>(null);
const commentSuccessMessage = ref<string | null>(null);

function handleOpenNewComment() {
  replyParentId.value = null;
  commentSubmitError.value = null;
  commentSuccessMessage.value = null;
  isCommentModalOpen.value = true;
}

function handleOpenReplyComment(parentId: string) {
  replyParentId.value = parentId;
  commentSubmitError.value = null;
  commentSuccessMessage.value = null;
  isCommentModalOpen.value = true;
}

async function handleCommentSubmit(values: CommentFormValues) {
  if (!mainProduct.value || isSubmittingComment.value) return;
  isSubmittingComment.value = true;
  commentSubmitError.value = null;
  commentSuccessMessage.value = null;

  const tempId = `local_${Date.now()}`;
  const optimisticItem: CommentDto = {
    id: tempId,
    productId: mainProduct.value.id,
    firstName: values.firstName,
    rating: replyParentId.value ? null : (values.rating ?? 5),
    commentText: values.commentText,
    createdAt: new Date().toISOString(),
    isPending: true,
    parentCommentId: replyParentId.value,
    replies: [],
  };

  addOptimisticComment(optimisticItem);

  try {
    const res = await $fetch<{
      success: boolean;
      message: string;
      comment: CommentDto;
    }>('/api/comments', {
      method: 'POST',
      body: {
        productId: mainProduct.value.id,
        firstName: values.firstName,
        phone: values.phone,
        rating: replyParentId.value ? null : (values.rating ?? 5),
        commentText: values.commentText,
        parentId: replyParentId.value,
      },
    });

    if (res.success) {
      replaceOptimisticComment(tempId, {
        ...res.comment,
        isPending: res.comment.status !== 'approved',
      });
      commentSuccessMessage.value = res.message;
    } else {
      removeOptimisticComment(tempId);
    }
  } catch (err) {
    removeOptimisticComment(tempId);
    commentSubmitError.value = extractErrorMessage(
      err,
      'خطا در ثبت دیدگاه شما رخ داد.',
    );
  } finally {
    isSubmittingComment.value = false;
  }
}

const siteBaseUrl = computed(() =>
  (runtimeConfig.public.siteUrl || 'https://caferaz.ir').replace(/\/+$/, ''),
);

const productDescription = computed(
  () => mainProduct.value?.description || siteContent.value.layout.brandSubtitle,
);

const ratingStats = computed(() => {
  const rated = comments.value.filter(
    (c) =>
      typeof c.rating === 'number' &&
      c.rating >= 1 &&
      c.rating <= 5 &&
      !c.isPending,
  );
  if (rated.length === 0) return { average: 0, count: 0, label: null as string | null };
  const sum = rated.reduce((acc, c) => acc + (c.rating ?? 0), 0);
  const avg = Number((sum / rated.length).toFixed(1));
  return {
    average: avg,
    count: rated.length,
    label: `${toPersianDigits(String(avg).replace('.', '٫'))} از ۵ (${toPersianDigits(rated.length)} دیدگاه)`,
  };
});

function escapeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

const jsonLdString = computed(() => {
  if (!mainProduct.value) return '';
  const arabica =
    mainProduct.value.pricing?.pricePerKgArabica ??
    DEFAULT_PRODUCT_PRICING.pricePerKgArabica;
  const robusta =
    mainProduct.value.pricing?.pricePerKgRobusta ??
    DEFAULT_PRODUCT_PRICING.pricePerKgRobusta;

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: mainProduct.value.name,
    description: productDescription.value,
    image: `${siteBaseUrl.value}/landing-page-main-pic.webp`,
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'IRR',
      lowPrice: Math.min(arabica, robusta) * 10,
      highPrice: Math.max(arabica, robusta) * 10,
      offerCount: String(siteContent.value.product.blends.length),
      availability:
        mainProduct.value.stockArabicaGrams +
          mainProduct.value.stockRobustaGrams >
        0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
  };

  if (ratingStats.value.count > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: String(ratingStats.value.average),
      reviewCount: String(ratingStats.value.count),
    };
  }

  return escapeJsonLd(schema);
});

const faqJsonLdString = computed(() => {
  if (faqs.value.length === 0) return '';
  return escapeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.value.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
  });
});

useSeoMeta({
  title: () =>
    mainProduct.value
      ? `${mainProduct.value.name} | ${siteContent.value.layout.brandName}`
      : 'کافه راز | خرید قهوه فله اسپرسو',
  description: () => productDescription.value,
  ogTitle: () => mainProduct.value?.name || 'کافه راز | خرید قهوه فله اسپرسو',
  ogDescription: () => productDescription.value,
  ogImage: () => `${siteBaseUrl.value}/landing-page-main-pic.webp`,
  ogType: 'website',
  twitterCard: 'summary_large_image',
});

useHead({
  link: computed(() => [{ rel: 'canonical', href: siteBaseUrl.value }]),
  script: computed(() => {
    const scripts: { type: 'application/ld+json'; innerHTML: string }[] = [];
    if (jsonLdString.value) {
      scripts.push({
        type: 'application/ld+json',
        innerHTML: jsonLdString.value,
      });
    }
    if (faqJsonLdString.value) {
      scripts.push({
        type: 'application/ld+json',
        innerHTML: faqJsonLdString.value,
      });
    }
    return scripts;
  }),
});
</script>

<template>
  <div
    class="min-h-screen bg-background text-foreground pb-24 lg:pb-20 overflow-x-clip min-w-0"
  >
    <!-- ۱. حالت در حال بارگذاری با اسکلتون هم‌اندازه (CLS = 0) -->
    <ProductPageSkeleton v-if="status === 'pending' && !mainProduct" />

    <!-- ۲. حالت خطا همراه با دکمه تلاش مجدد (اصل قرمز ۱۱) -->
    <div
      v-else-if="error && !mainProduct"
      class="max-w-lg mx-auto my-20 p-8 bg-stone-900/40 border border-stone-800 rounded-3xl text-center space-y-4"
    >
      <div
        class="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto"
      >
        <AlertCircle class="w-7 h-7" />
      </div>
      <h2 class="text-lg font-black text-stone-100">
        {{
          error.statusCode === 404
            ? siteContent.error.notFoundTitle
            : siteContent.error.errorTitle
        }}
      </h2>
      <p class="text-xs text-stone-400 leading-relaxed">
        {{
          error.statusCode === 404
            ? siteContent.error.notFoundDesc
            : siteContent.error.errorDesc
        }}
      </p>
      <BaseButton
        class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-black px-6 py-2.5 rounded-xl text-xs"
        @click="refresh()"
      >
        <RotateCcw class="w-4 h-4 ml-1.5" />
        {{ siteContent.error.errorRetryBtn }}
      </BaseButton>
    </div>

    <!-- ۳. حالت خالی (در صورت عدم وجود محصول فعال) -->
    <div
      v-else-if="!mainProduct"
      class="max-w-lg mx-auto my-20 p-8 bg-stone-900/20 border border-dashed border-stone-800 rounded-3xl text-center space-y-3"
    >
      <p class="text-sm font-bold text-stone-300">
        در حال حاضر محصول فعالی برای نمایش وجود ندارد.
      </p>
    </div>

    <!-- ۴. حالت موفق با ErrorBoundary اختصاصی برای هر بخش اصلی -->
    <template v-else>
      <div
        class="w-full max-w-7xl mx-auto px-4 py-8 sm:py-12 relative"
        dir="rtl"
      >
        <div
          class="absolute top-0 right-0 w-full max-w-sm sm:max-w-md h-72 sm:h-96 overflow-hidden pointer-events-none -z-10"
        >
          <div
            class="w-72 sm:w-96 h-72 sm:h-96 bg-gold-500/[0.04] rounded-full blur-3xl"
          />
        </div>

        <SectionErrorBoundary>
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div class="lg:col-span-5 space-y-6">
              <ProductVisuals
                :product-name="mainProduct.name"
                :hero-copy="siteContent.hero"
                :rating-label="ratingStats.label"
                :image-url="espressoCoverImage"
              />
            </div>

            <div class="lg:col-span-7 space-y-6 sm:space-y-8 lg:pl-2">
              <div>
                <div
                  v-if="roastInfo"
                  class="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold bg-gold-500/10 text-gold-400 border border-gold-500/25 mb-2.5 sm:mb-3 select-none shadow-sm shadow-gold-500/5"
                >
                  <Flame
                    class="w-3.5 h-3.5 text-gold-500 fill-gold-500/20 animate-pulse shrink-0"
                  />
                  <span>
                    {{ roastInfo.freshnessLabel }} •
                    {{ toPersianDigits(roastInfo.formattedDate) }}
                  </span>
                </div>

                <h1
                  class="text-xl sm:text-2xl lg:text-4xl font-black text-stone-100 tracking-tight mb-2 sm:mb-3"
                >
                  {{ mainProduct.name }}
                </h1>
                <p
                  class="text-xs sm:text-sm text-stone-400 leading-relaxed max-w-2xl"
                >
                  {{ productDescription }}
                </p>
              </div>

              <WeightSelector
                :weights="availableWeights"
                :selected-weight="selectedWeight"
                :is-custom-weight="isCustomWeight"
                :custom-weight-val="customWeightVal"
                :allow-custom-weight="allowCustomWeight"
                :min-custom-weight-grams="minCustomWeightGrams"
                :max-custom-weight-grams="maxCustomWeightGrams"
                :product-copy="siteContent.product"
                @select-preset="selectPresetWeight"
                @enable-custom="enableCustomWeight"
                @update-custom="updateCustomWeight"
                @blur-custom="normalizeCustomWeightOnBlur"
              />

              <BlendSelector
                v-model:selected-blend="selectedBlend"
                :blends="availableBlends"
                :blend-profile="blendProfile"
                :product-copy="siteContent.product"
              />

              <GrindSelector
                v-model:selected-grind="selectedGrind"
                :grinds="availableGrinds"
                :product-copy="siteContent.product"
              />

              <QuantitySelector
                v-model:quantity="quantity"
                :remaining-stock-count="remainingStockCount"
                :product-copy="siteContent.product"
              />

              <PriceSummary
                :base-price="priceMetrics.basePrice"
                :final-price="priceMetrics.finalPrice"
                :is-out-of-stock="isOutOfStock"
                :product-copy="siteContent.product"
                :roast-info="roastInfo"
                @checkout="addSelectionToCart"
              />
            </div>
          </div>
        </SectionErrorBoundary>

        <SectionErrorBoundary wrapper-class="my-6">
          <ProductTabsSection
            :description="productDescription"
            :comments="comments"
            :product-copy="siteContent.product"
            @open-new-comment="handleOpenNewComment"
            @open-reply-comment="handleOpenReplyComment"
          />
        </SectionErrorBoundary>

        <CommentModal
          v-model:open="isCommentModalOpen"
          :reply-parent-id="replyParentId"
          :is-submitting="isSubmittingComment"
          :submit-error="commentSubmitError"
          :submit-success-message="commentSuccessMessage"
          :product-copy="siteContent.product"
          :default-name="currentUser?.name || ''"
          :default-phone="currentUser?.phone || ''"
          @submit="handleCommentSubmit"
          @dismiss-success="commentSuccessMessage = null"
        />

        <MobileStickyBar
          :base-price="priceMetrics.basePrice"
          :final-price="priceMetrics.finalPrice"
          :is-out-of-stock="isOutOfStock"
          :product-copy="siteContent.product"
          @checkout="addSelectionToCart"
        />
      </div>

      <SectionErrorBoundary wrapper-class="max-w-7xl mx-auto px-4 my-4">
        <CrossSellShowcase
          :sections="activeSections"
          :featured-items="featuredItems"
          :get-quantity="getSkuQuantityInCart"
          @add="(item) => addStandardSku(item, 1)"
          @increment="handleIncrementFeatured"
          @decrement="handleDecrementFeatured"
        />
      </SectionErrorBoundary>

      <SectionErrorBoundary wrapper-class="max-w-7xl mx-auto px-4 my-6">
        <WhyCafeRaz :content="siteContent.whyUs" />
      </SectionErrorBoundary>

      <SectionErrorBoundary wrapper-class="max-w-4xl mx-auto px-4 my-6">
        <FaqSection :header="siteContent.faqHeader" :faqs="faqs" />
      </SectionErrorBoundary>
    </template>
  </div>
</template>
