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
    class="border-b border-hairline pb-9 sm:pb-12 pt-2 sm:pt-4"
    dir="rtl"
  >
    <div
      :class="[
        'grid grid-cols-1 gap-8 lg:gap-14 items-center',
        hasValidImage ? 'lg:grid-cols-12' : 'max-w-3xl',
      ]"
    >
      <div
        :class="[
          'space-y-4 sm:space-y-5 text-right',
          hasValidImage &&
            (props.variant === 'instant'
              ? 'lg:col-span-7'
              : 'lg:col-span-7 lg:order-2'),
        ]"
      >
        <div class="flex items-center gap-3 text-[11px] font-semibold text-brass">
          <span class="w-5 h-px bg-brass/70" aria-hidden="true" />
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
            <dt class="text-[11px] text-ink-muted">نحوه ارسال</dt>
            <dd class="font-bold text-ink mt-0.5">
              {{ POSTPAID_SHIPPING_LABEL }}
            </dd>
          </div>
          <template
            v-if="
              props.shipping.freeShippingEnabled &&
              props.shipping.freeShippingMinAmount > 0
            "
          >
            <span class="hidden sm:block h-7 w-px bg-hairline" aria-hidden="true" />
            <div>
              <dt class="text-[11px] text-ink-muted">ارسال رایگان</dt>
              <dd class="font-bold text-emerald-400 mt-0.5 tabular-nums">
                بالای {{ formatPersianNumber(props.shipping.freeShippingMinAmount) }} تومان
              </dd>
            </div>
          </template>
        </dl>
      </div>

      <div
        v-if="hasValidImage"
        :class="[
          props.variant === 'instant'
            ? 'lg:col-span-5'
            : 'lg:col-span-5 lg:order-1',
        ]"
      >
        <div class="overflow-hidden rounded-xl bg-surface aspect-[4/3]">
          <img
            :src="props.section.coverImageUrl!"
            :alt="props.section.title"
            class="w-full h-full object-cover"
            loading="eager"
            @error="markFailed(props.section.coverImageUrl)"
          />
        </div>
      </div>
    </div>
  </header>
</template>
