<script setup lang="ts">
import { X, Plus, Flame, Info, Image as ImageIcon } from 'lucide-vue-next';

interface Props {
  blends: EspressoBlendOptionDto[];
  fallbackImageUrl?: string | null;
  productCopy: SiteProductContent;
  roastInfo?: RoastInfo | null;
  calculatePrice: (
    blend: EspressoBlendOptionDto,
    weightGrams: number,
  ) => { basePrice: number; finalPrice: number };
  isOutOfStock: (blend: EspressoBlendOptionDto, weightGrams: number) => boolean;
}

const props = withDefaults(defineProps<Props>(), {
  fallbackImageUrl: '/landing-page-main-pic.webp',
  roastInfo: null,
});

const emit = defineEmits<{
  addVariant: [blend: EspressoBlendOptionDto, weightGrams: number];
}>();

const PRESET_WEIGHTS = [
  { grams: 500, label: '۵۰۰ گرم' },
  { grams: 1000, label: '۱ کیلوگرم' },
] as const;

const selectedBlendId = ref<string | null>(props.blends[0]?.id ?? null);
const isMobileDetailsOpen = ref(false);
const failedUrls = ref<Record<string, boolean>>({});

watch(
  () => props.blends,
  (list) => {
    if (
      list.length > 0 &&
      (!selectedBlendId.value || !list.some((b) => b.id === selectedBlendId.value))
    ) {
      selectedBlendId.value = list[0]!.id;
    }
  },
  { immediate: true },
);

const activeBlend = computed<EspressoBlendOptionDto | null>(
  () =>
    props.blends.find((b) => b.id === selectedBlendId.value) ??
    props.blends[0] ??
    null,
);

function getBlendImage(blend: EspressoBlendOptionDto): string | null {
  const src = blend.imageUrl || props.fallbackImageUrl || null;
  if (!src || failedUrls.value[src]) return null;
  return src;
}

function markFailed(src: string | null) {
  if (!src) return;
  failedUrls.value = { ...failedUrls.value, [src]: true };
}

function selectBlendCard(blend: EspressoBlendOptionDto, openMobilePanel = false) {
  selectedBlendId.value = blend.id;
  if (openMobilePanel) {
    isMobileDetailsOpen.value = true;
  }
}

function handleAddVariant(blend: EspressoBlendOptionDto, weightGrams: number) {
  selectedBlendId.value = blend.id;
  emit('addVariant', blend, weightGrams);
}
</script>

<template>
  <section class="space-y-6 text-right" dir="rtl">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
      <div class="space-y-1">
        <h2 class="text-sm sm:text-base font-bold text-ink">
          انتخاب ترکیب قهوه و وزن بسته
        </h2>
        <p class="text-[11px] sm:text-xs text-ink-muted">
          روی هر محصول کلیک کنید تا ویژگی‌های طعمی در پنجره کنار نمایش داده شود. نوع آسیاب در مرحله نهایی کردن سفارش انتخاب می‌شود.
        </p>
      </div>
      <div
        v-if="props.roastInfo"
        class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-brass tabular-nums"
      >
        <Flame class="w-3.5 h-3.5 shrink-0" :stroke-width="1.75" />
        <span>{{ props.roastInfo.freshnessLabel }}</span>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      <div class="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <article
          v-for="blend in props.blends"
          :key="blend.id"
          :class="[
            'rounded-xl border p-3.5 sm:p-4 transition-colors cursor-pointer flex flex-col justify-between gap-3.5',
            selectedBlendId === blend.id
              ? 'border-brass bg-brass/5'
              : 'border-hairline bg-surface hover:border-hairline-strong',
          ]"
          @click="selectBlendCard(blend)"
        >
          <div class="space-y-3">
            <div class="relative aspect-[16/10] rounded-lg overflow-hidden bg-surface-elevated">
              <img
                v-if="getBlendImage(blend)"
                :src="getBlendImage(blend)!"
                :alt="blend.title"
                class="w-full h-full object-cover"
                loading="lazy"
                @error="markFailed(blend.imageUrl || props.fallbackImageUrl || null)"
              />
              <div
                v-else
                class="w-full h-full flex items-center justify-center text-ink-muted/35"
                aria-hidden="true"
              >
                <ImageIcon class="w-7 h-7" :stroke-width="1.35" />
              </div>

              <button
                type="button"
                aria-label="مشاهده ویژگی‌ها و توضیحات"
                class="lg:hidden absolute bottom-2 left-2 px-2 py-1 rounded-md bg-canvas/85 backdrop-blur-xs border border-hairline text-[10px] font-semibold text-ink inline-flex items-center gap-1 cursor-pointer"
                @click.stop="selectBlendCard(blend, true)"
              >
                <Info class="w-3 h-3 text-brass" />
                <span>ویژگی‌ها</span>
              </button>
            </div>

            <div class="space-y-1">
              <div class="flex items-start justify-between gap-2">
                <h3 class="text-sm font-bold text-ink leading-snug">
                  {{ blend.title }}
                </h3>
                <span
                  :class="[
                    'mt-1.5 size-2 rounded-full shrink-0 transition-colors',
                    selectedBlendId === blend.id ? 'bg-brass' : 'bg-hairline-strong',
                  ]"
                />
              </div>
              <p class="text-[11px] text-ink-muted leading-5 line-clamp-2">
                {{ blend.tasteNote || blend.description }}
              </p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 pt-2 border-t border-hairline/70">
            <button
              v-for="w in PRESET_WEIGHTS"
              :key="w.grams"
              type="button"
              :disabled="props.isOutOfStock(blend, w.grams)"
              class="rounded-lg border border-hairline-strong bg-surface-sunken hover:border-brass hover:bg-brass/10 px-2.5 py-2 text-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex flex-col items-center gap-1"
              @click.stop="handleAddVariant(blend, w.grams)"
            >
              <span class="text-[11px] font-bold text-ink-soft inline-flex items-center gap-1">
                <Plus class="w-3 h-3 text-brass shrink-0" />
                <span>{{ w.label }}</span>
              </span>
              <span class="text-[11px] font-black text-ink tabular-nums">
                {{
                  props.isOutOfStock(blend, w.grams)
                    ? 'ناموجود'
                    : `${formatPersianNumber(props.calculatePrice(blend, w.grams).finalPrice)} ت`
                }}
              </span>
              <span
                v-if="
                  !props.isOutOfStock(blend, w.grams) &&
                  props.calculatePrice(blend, w.grams).finalPrice <
                    props.calculatePrice(blend, w.grams).basePrice
                "
                class="text-[9px] text-ink-muted line-through tabular-nums leading-none"
              >
                {{ formatPersianNumber(props.calculatePrice(blend, w.grams).basePrice) }}
              </span>
            </button>
          </div>
        </article>
      </div>

      <aside
        v-if="activeBlend"
        class="hidden lg:block lg:col-span-4 lg:sticky lg:top-24 rounded-xl border border-hairline-strong bg-surface p-5 space-y-5 shadow-lg shadow-black/20"
      >
        <div class="space-y-2 border-b border-hairline pb-4">
          <span class="text-[11px] font-semibold text-brass block">
            {{ props.productCopy.blendProfileTitle }}
          </span>
          <h3 class="text-base font-black text-ink leading-snug">
            {{ activeBlend.title }}
          </h3>
          <p class="text-xs text-ink-muted leading-6">
            {{ activeBlend.description }}
          </p>
        </div>

        <div class="space-y-4">
          <div class="space-y-2">
            <div class="h-2.5 w-full bg-surface-sunken rounded-sm overflow-hidden flex" dir="rtl">
              <div
                v-if="activeBlend.robustaPct > 0"
                :style="{ width: `${activeBlend.robustaPct}%` }"
                class="h-full bg-ink-muted/45 transition-all duration-300"
              />
              <div
                v-if="activeBlend.arabicaPct > 0"
                :style="{ width: `${activeBlend.arabicaPct}%` }"
                class="h-full bg-brass transition-all duration-300"
              />
            </div>
            <div class="flex items-center justify-between text-[11px] text-ink-muted tabular-nums">
              <span>
                {{ props.productCopy.robustaLabel }}:
                <strong class="text-ink-soft font-semibold">{{ toPersianDigits(activeBlend.robustaPct) }}٪</strong>
              </span>
              <span>
                {{ props.productCopy.arabicaLabel }}:
                <strong class="text-brass font-semibold">{{ toPersianDigits(activeBlend.arabicaPct) }}٪</strong>
              </span>
            </div>
          </div>

          <div class="space-y-3 text-[11px]">
            <div class="space-y-1">
              <div class="flex justify-between">
                <span class="text-ink-muted">{{ props.productCopy.caffeineLabel }}</span>
                <span class="text-ink font-semibold tabular-nums">{{ toPersianDigits(activeBlend.caffeine) }}٪</span>
              </div>
              <div class="h-[3px] w-full bg-hairline overflow-hidden">
                <div
                  :style="{ width: `${activeBlend.caffeine}%` }"
                  class="h-full bg-brass transition-all duration-300"
                />
              </div>
            </div>

            <div class="space-y-1">
              <div class="flex justify-between">
                <span class="text-ink-muted">{{ props.productCopy.bodyLabel }}</span>
                <span class="text-ink font-semibold tabular-nums">{{ toPersianDigits(activeBlend.body) }}٪</span>
              </div>
              <div class="h-[3px] w-full bg-hairline overflow-hidden">
                <div
                  :style="{ width: `${activeBlend.body}%` }"
                  class="h-full bg-paper transition-all duration-300"
                />
              </div>
            </div>

            <div class="space-y-1">
              <div class="flex justify-between">
                <span class="text-ink-muted">{{ props.productCopy.aromaLabel }}</span>
                <span class="text-ink font-semibold tabular-nums">{{ toPersianDigits(activeBlend.aroma) }}٪</span>
              </div>
              <div class="h-[3px] w-full bg-hairline overflow-hidden">
                <div
                  :style="{ width: `${activeBlend.aroma}%` }"
                  class="h-full bg-brass/75 transition-all duration-300"
                />
              </div>
            </div>
          </div>
        </div>

        <p
          v-if="activeBlend.tasteNote"
          class="text-xs font-medium text-brass border-r-2 border-brass pr-3 py-0.5 leading-6"
        >
          {{ activeBlend.tasteNote }}
        </p>

        <div class="pt-3 border-t border-hairline text-[11px] text-ink-muted leading-6">
          نوع آسیاب (دانه کامل، اسپرسو، موکاپات، ترک یا فرانسه) هنگام نهایی کردن سفارش انتخاب می‌شود.
        </div>
      </aside>
    </div>

    <Teleport to="body">
      <Transition name="modal-fade">
        <div
          v-if="isMobileDetailsOpen && activeBlend"
          class="lg:hidden fixed inset-0 z-50 flex items-end justify-center"
          dir="rtl"
        >
          <div
            class="fixed inset-0 bg-black/65 backdrop-blur-xs"
            @click="isMobileDetailsOpen = false"
          />
          <div class="relative z-10 w-full rounded-t-2xl bg-surface border-t border-hairline-strong p-5 space-y-4 max-h-[82dvh] overflow-y-auto">
            <div class="flex items-start justify-between gap-3">
              <div>
                <span class="text-[10px] font-semibold text-brass block">
                  {{ props.productCopy.blendProfileTitle }}
                </span>
                <h3 class="text-base font-black text-ink mt-0.5">
                  {{ activeBlend.title }}
                </h3>
              </div>
              <button
                type="button"
                aria-label="بستن"
                class="size-8 rounded-md text-ink-muted hover:text-ink inline-flex items-center justify-center"
                @click="isMobileDetailsOpen = false"
              >
                <X class="w-4 h-4" />
              </button>
            </div>

            <p class="text-xs text-ink-muted leading-6">
              {{ activeBlend.description }}
            </p>

            <div class="space-y-2.5 text-[11px]">
              <div class="flex justify-between text-ink-muted tabular-nums">
                <span>روبوستا: {{ toPersianDigits(activeBlend.robustaPct) }}٪</span>
                <span class="text-brass font-semibold">عربیکا: {{ toPersianDigits(activeBlend.arabicaPct) }}٪</span>
              </div>
              <div class="h-2.5 w-full bg-surface-sunken rounded-sm overflow-hidden flex">
                <div :style="{ width: `${activeBlend.robustaPct}%` }" class="h-full bg-ink-muted/45" />
                <div :style="{ width: `${activeBlend.arabicaPct}%` }" class="h-full bg-brass" />
              </div>
              <div class="grid grid-cols-3 gap-3 pt-2 text-center">
                <div class="rounded-lg bg-surface-sunken p-2">
                  <span class="text-ink-muted block text-[10px]">کافئین</span>
                  <span class="text-ink font-bold tabular-nums">{{ toPersianDigits(activeBlend.caffeine) }}٪</span>
                </div>
                <div class="rounded-lg bg-surface-sunken p-2">
                  <span class="text-ink-muted block text-[10px]">غلظت</span>
                  <span class="text-ink font-bold tabular-nums">{{ toPersianDigits(activeBlend.body) }}٪</span>
                </div>
                <div class="rounded-lg bg-surface-sunken p-2">
                  <span class="text-ink-muted block text-[10px]">عطر</span>
                  <span class="text-ink font-bold tabular-nums">{{ toPersianDigits(activeBlend.aroma) }}٪</span>
                </div>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2 pt-2 border-t border-hairline">
              <BaseButton
                v-for="w in PRESET_WEIGHTS"
                :key="w.grams"
                size="sm"
                :disabled="props.isOutOfStock(activeBlend, w.grams)"
                class="w-full flex-col h-auto py-2 gap-0.5"
                @click="
                  handleAddVariant(activeBlend, w.grams);
                  isMobileDetailsOpen = false;
                "
              >
                <span class="text-[11px] font-bold">{{ w.label }}</span>
                <span class="text-[11px] tabular-nums">
                  {{
                    props.isOutOfStock(activeBlend, w.grams)
                      ? 'ناموجود'
                      : `${formatPersianNumber(props.calculatePrice(activeBlend, w.grams).finalPrice)} تومان`
                  }}
                </span>
              </BaseButton>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </section>
</template>
