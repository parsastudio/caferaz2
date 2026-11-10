<script setup lang="ts">
import { Flame, AlertCircle, RotateCcw } from 'lucide-vue-next';
import { extractErrorMessage, toPersianDigits } from '~/core/normalizers';
import type { BootstrapPayload } from '~/domain/bootstrap.schema';
import type { CommentDto, CommentFormValues } from '~/domain/comment.schema';

const { setAuthStatus } = useAuthState();
const {
  siteContent,
  faqs,
  mainProduct,
  activeCoupons,
  comments,
  serverTodayStr,
  hydrateFromBootstrap,
  addOptimisticComment,
  replaceOptimisticComment,
  removeOptimisticComment,
} = useSiteData();

const { data, status, error, refresh } = await useFetch<BootstrapPayload>(
  '/api/bootstrap',
  {
    key: 'caferaz-home-bootstrap',
  },
);

if (data.value) {
  hydrateFromBootstrap(data.value);
  setAuthStatus(data.value.authStatus);
}

watch(data, (newVal) => {
  if (newVal) {
    hydrateFromBootstrap(newVal);
    setAuthStatus(newVal.authStatus);
  }
});

const {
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
  openCheckoutModal,
} = useCoffeeCustomizer(mainProduct, activeCoupons, serverTodayStr);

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

const jsonLdString = computed(() => {
  if (!mainProduct.value) return '';
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: mainProduct.value.name,
    description:
      siteContent.value.layout.brandSubtitle || mainProduct.value.description,
    image: 'https://caferaz.ir/landing-page-main-pic.webp',
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'IRR',
      lowPrice:
        (mainProduct.value.pricing?.pricePerKgRobusta || 1800000) * 10,
      highPrice:
        (mainProduct.value.pricing?.pricePerKgArabica || 2200000) * 10,
      offerCount: '5',
      availability:
        mainProduct.value.stockGrams > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.9',
      reviewCount: '84',
    },
  });
});

useHead({
  script: computed(() =>
    jsonLdString.value
      ? [
          {
            type: 'application/ld+json',
            innerHTML: jsonLdString.value,
          },
        ]
      : [],
  ),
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
        {{ siteContent.error.errorTitle }}
      </h2>
      <p class="text-xs text-stone-400 leading-relaxed">
        {{ siteContent.error.errorDesc }}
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

        <NuxtErrorBoundary>
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div class="lg:col-span-5 space-y-6">
              <ProductVisuals
                :product-name="mainProduct.name"
                :hero-copy="siteContent.hero"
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
                  {{
                    siteContent.layout.brandSubtitle || mainProduct.description
                  }}
                </p>
              </div>

              <WeightSelector
                :selected-weight="selectedWeight"
                :is-custom-weight="isCustomWeight"
                :custom-weight-val="customWeightVal"
                :product-copy="siteContent.product"
                @select-preset="selectPresetWeight"
                @enable-custom="enableCustomWeight"
                @update-custom="updateCustomWeight"
                @blur-custom="normalizeCustomWeightOnBlur"
              />

              <BlendSelector
                v-model:selected-blend="selectedBlend"
                :blend-profile="blendProfile"
                :product-copy="siteContent.product"
              />

              <GrindSelector
                v-model:selected-grind="selectedGrind"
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
                @checkout="openCheckoutModal"
              />
            </div>
          </div>

          <template #error="{ error: sectionErr, clearError }">
            <div
              class="bg-stone-900/30 border border-stone-850 rounded-2xl p-6 text-center space-y-3 my-4"
            >
              <p class="text-xs font-bold text-stone-300">
                {{
                  sectionErr?.message || siteContent.error.widgetErrorDefault
                }}
              </p>
              <BaseButton
                size="sm"
                variant="outline"
                @click="clearError()"
              >
                <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
                {{ siteContent.error.widgetErrorRetry }}
              </BaseButton>
            </div>
          </template>
        </NuxtErrorBoundary>

        <NuxtErrorBoundary>
          <ProductTabsSection
            :description="
              siteContent.layout.brandSubtitle || mainProduct.description
            "
            :comments="comments"
            :product-copy="siteContent.product"
            @open-new-comment="handleOpenNewComment"
            @open-reply-comment="handleOpenReplyComment"
          />

          <template #error="{ clearError }">
            <div
              class="bg-stone-900/30 border border-stone-850 rounded-2xl p-6 text-center space-y-3 my-6"
            >
              <p class="text-xs font-bold text-stone-300">
                {{ siteContent.error.widgetErrorDefault }}
              </p>
              <BaseButton
                size="sm"
                variant="outline"
                @click="clearError()"
              >
                <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
                {{ siteContent.error.widgetErrorRetry }}
              </BaseButton>
            </div>
          </template>
        </NuxtErrorBoundary>

        <CommentModal
          v-model:open="isCommentModalOpen"
          :reply-parent-id="replyParentId"
          :is-submitting="isSubmittingComment"
          :submit-error="commentSubmitError"
          :submit-success-message="commentSuccessMessage"
          :product-copy="siteContent.product"
          @submit="handleCommentSubmit"
          @dismiss-success="commentSuccessMessage = null"
        />

        <MobileStickyBar
          :base-price="priceMetrics.basePrice"
          :final-price="priceMetrics.finalPrice"
          :is-out-of-stock="isOutOfStock"
          :product-copy="siteContent.product"
          @checkout="openCheckoutModal"
        />

        <CheckoutModal />
      </div>

      <NuxtErrorBoundary>
        <WhyCafeRaz :content="siteContent.whyUs" />
        <template #error="{ clearError }">
          <div
            class="max-w-7xl mx-auto px-4 my-6 bg-stone-900/30 border border-stone-850 rounded-2xl p-6 text-center space-y-3"
          >
            <p class="text-xs font-bold text-stone-300">
              {{ siteContent.error.widgetErrorDefault }}
            </p>
            <BaseButton size="sm" variant="outline" @click="clearError()">
              <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
              {{ siteContent.error.widgetErrorRetry }}
            </BaseButton>
          </div>
        </template>
      </NuxtErrorBoundary>

      <NuxtErrorBoundary>
        <FaqSection :header="siteContent.faqHeader" :faqs="faqs" />
        <template #error="{ clearError }">
          <div
            class="max-w-4xl mx-auto px-4 my-6 bg-stone-900/30 border border-stone-850 rounded-2xl p-6 text-center space-y-3"
          >
            <p class="text-xs font-bold text-stone-300">
              {{ siteContent.error.widgetErrorDefault }}
            </p>
            <BaseButton size="sm" variant="outline" @click="clearError()">
              <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
              {{ siteContent.error.widgetErrorRetry }}
            </BaseButton>
          </div>
        </template>
      </NuxtErrorBoundary>
    </template>
  </div>
</template>
