<script setup lang="ts">
interface Props {
  section: StoreSectionDto;
  variant: 'instant' | 'powders';
  totalItems: number;
  availableItems: number;
  shipping: ShippingConfig;
}

const props = defineProps<Props>();

const failedUrls = ref<Record<string, boolean>>({});
const hasValidImage = computed(
  () =>
    Boolean(props.section.coverImageUrl) &&
    !failedUrls.value[props.section.coverImageUrl!],
);

function markFailed(url: string | null) {
  if (!url) return;
  failedUrls.value = { ...failedUrls.value, [url]: true };
}
</script>

<template>
  <header
    class="border-b border-hairline pb-10 sm:pb-14 pt-2 sm:pt-4"
    dir="rtl"
  >
    <div
      :class="[
        'grid grid-cols-1 gap-8 lg:gap-14 items-center',
        props.variant === 'instant'
          ? 'lg:grid-cols-12'
          : 'lg:grid-cols-12',
      ]"
    >
      <div
        :class="[
          'space-y-5 text-right',
          props.variant === 'instant'
            ? 'lg:col-span-7'
            : 'lg:col-span-7 lg:order-2',
        ]"
      >
        <div class="flex items-center gap-3 text-[11px] font-semibold text-brass tracking-wide">
          <span class="w-6 h-px bg-brass/70" aria-hidden="true" />
          <span>{{ props.variant === 'instant' ? 'قفسه مصرف روزانه' : 'منوی بار گرم' }}</span>
        </div>

        <h1 class="text-3xl sm:text-5xl font-black text-ink tracking-tight leading-[1.18]">
          {{ props.section.title }}
        </h1>

        <p
          v-if="props.section.subtitle"
          class="text-sm sm:text-base font-medium text-ink-soft leading-relaxed max-w-xl"
        >
          {{ props.section.subtitle }}
        </p>

        <p
          v-if="props.section.description"
          class="text-xs sm:text-sm text-ink-muted leading-7 max-w-xl"
        >
          {{ props.section.description }}
        </p>

        <dl
          class="pt-4 border-t border-hairline/80 flex flex-wrap items-center gap-x-8 gap-y-3 text-xs"
        >
          <div>
            <dt class="text-[11px] text-ink-muted">اقلام این بخش</dt>
            <dd class="font-bold text-ink mt-0.5 tabular-nums">
              {{ toPersianDigits(props.availableItems) }} از {{ toPersianDigits(props.totalItems) }} موجود
            </dd>
          </div>
          <span class="hidden sm:block h-7 w-px bg-hairline" aria-hidden="true" />
          <div>
            <dt class="text-[11px] text-ink-muted">ارسال تهران</dt>
            <dd class="font-bold text-ink mt-0.5 tabular-nums">
              {{ formatPersianNumber(props.shipping.tehranDeliveryFee) }} تومان
            </dd>
          </div>
          <span class="hidden sm:block h-7 w-px bg-hairline" aria-hidden="true" />
          <div>
            <dt class="text-[11px] text-ink-muted">پست پیشتاز</dt>
            <dd class="font-bold text-ink mt-0.5 tabular-nums">
              {{ formatPersianNumber(props.shipping.otherCitiesDeliveryFee) }} تومان
            </dd>
          </div>
        </dl>
      </div>

      <div
        :class="[
          props.variant === 'instant'
            ? 'lg:col-span-5'
            : 'lg:col-span-5 lg:order-1',
        ]"
      >
        <div
          v-if="hasValidImage"
          class="overflow-hidden rounded-xl bg-surface aspect-[4/3]"
        >
          <img
            :src="props.section.coverImageUrl!"
            :alt="props.section.title"
            class="w-full h-full object-cover"
            loading="eager"
            @error="markFailed(props.section.coverImageUrl)"
          />
        </div>

        <div
          v-else-if="props.variant === 'instant'"
          class="rounded-xl bg-paper text-paper-ink aspect-[4/3] p-7 sm:p-9 flex flex-col justify-between border border-paper-ink/10"
        >
          <div class="flex items-center justify-between text-[11px] font-bold tracking-wider border-b border-paper-ink/15 pb-3">
            <span>کافه راز</span>
            <span class="tabular-nums">INSTANT / 02</span>
          </div>

          <div class="space-y-2 py-4">
            <p class="text-2xl sm:text-3xl font-black leading-tight tracking-tight">
              آماده‌سازی سریع،
              <br />
              طعم بی‌نقص
            </p>
            <p class="text-xs text-paper-ink/70 leading-relaxed max-w-xs">
              بسته‌بندی پلمپ برای مصرف روزانه خانه، سفر و محیط کار.
            </p>
          </div>

          <div class="flex items-center justify-between text-[11px] font-semibold border-t border-paper-ink/15 pt-3 text-paper-ink/75 tabular-nums">
            <span>{{ toPersianDigits(props.totalItems) }} محصول منتخب</span>
            <span>پلمپ کارگاهی</span>
          </div>
        </div>

        <div
          v-else
          class="rounded-xl bg-surface border border-hairline-strong/80 aspect-[4/3] p-7 sm:p-9 flex flex-col justify-between"
        >
          <div class="flex items-center justify-between text-[11px] font-semibold text-ink-muted border-b border-hairline pb-3">
            <span class="text-brass font-bold">بار نوشیدنی‌های گرم</span>
            <span class="tabular-nums">03 / WARM BAR</span>
          </div>

          <div class="space-y-2 py-4">
            <p class="text-2xl sm:text-3xl font-black text-ink leading-tight">
              عطر گرم،
              <br />
              بافت مخملی
            </p>
            <p class="text-xs text-ink-muted leading-relaxed max-w-xs">
              ترکیب‌های محبوب کافه‌ای، آماده سرو با آب جوش یا شیر داغ.
            </p>
          </div>

          <div class="flex items-center justify-between text-[11px] text-ink-muted border-t border-hairline pt-3 tabular-nums">
            <span>{{ toPersianDigits(props.totalItems) }} نوشیدنی</span>
            <span>مناسب سرو خانگی و کافه‌ای</span>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>
