<script setup lang="ts">
import { X, ArrowLeft, Plus } from 'lucide-vue-next';
import type { DetailedCartLine } from '~/composables/useCart';

interface Props {
  open: boolean;
  lines: DetailedCartLine[];
  priceMetrics: AdvancedPriceMetrics;
  activeSections: StoreSectionDto[];
  suggestions?: CatalogItemDto[];
  shipping?: ShippingConfig;
}

const props = withDefaults(defineProps<Props>(), {
  suggestions: () => [],
  shipping: () => ({
    freeShippingEnabled: DEFAULT_FREE_SHIPPING_ENABLED,
    freeShippingMinAmount: DEFAULT_FREE_SHIPPING_MIN_AMOUNT,
  }),
});

const emit = defineEmits<{
  close: [];
  increment: [key: string];
  decrement: [key: string];
  remove: [key: string];
  checkout: [];
  addSuggestion: [item: CatalogItemDto];
  navigate: [path: string];
}>();

const espressoLines = computed(() =>
  props.lines.filter((l) => l.itemType === 'custom_blend'),
);
const catalogLines = computed(() =>
  props.lines.filter((l) => l.itemType === 'standard_sku'),
);
const hasBothGroups = computed(
  () => espressoLines.value.length > 0 && catalogLines.value.length > 0,
);
const totalCount = computed(() =>
  props.lines.reduce((s, l) => s + l.quantity, 0),
);
const discountAmount = computed(() =>
  Math.max(0, props.priceMetrics.basePrice - props.priceMetrics.finalPrice),
);

const shippingStatus = computed(() =>
  resolveOrderShipping({
    orderSubtotal: props.priceMetrics.finalPrice,
    freeShippingEnabled: props.shipping.freeShippingEnabled,
    freeShippingMinAmount: props.shipping.freeShippingMinAmount,
  }),
);

const freeShippingProgressPct = computed(() => {
  const target = shippingStatus.value.freeShippingTarget;
  if (!target || target <= 0) return 0;
  return Math.min(
    100,
    Math.round((props.priceMetrics.finalPrice / target) * 100),
  );
});

function handleKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.open) {
    emit('close');
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (!import.meta.client) return;
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    }
  },
  { immediate: true },
);

onUnmounted(() => {
  if (!import.meta.client) return;
  document.body.style.overflow = '';
  window.removeEventListener('keydown', handleKeyDown);
});
</script>

<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="props.open"
        class="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end"
        dir="rtl"
      >
        <div
          class="fixed inset-0 bg-black/65 backdrop-blur-xs"
          @click="emit('close')"
        />

        <aside
          role="dialog"
          aria-modal="true"
          aria-label="سبد خرید"
          class="relative z-10 w-full sm:max-w-md max-h-[88dvh] sm:max-h-screen sm:h-full bg-surface border-t sm:border-t-0 sm:border-r border-hairline-strong rounded-t-2xl sm:rounded-none shadow-2xl shadow-black/50 flex flex-col"
        >
          <div class="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
            <span class="w-10 h-1 rounded-full bg-hairline-strong" />
          </div>

          <div class="px-6 py-4 border-b border-hairline flex items-center justify-between shrink-0">
            <div class="flex items-baseline gap-2.5">
              <h2 class="text-sm font-bold text-ink">سبد خرید</h2>
              <span
                v-if="totalCount > 0"
                class="text-xs text-ink-muted tabular-nums"
              >
                ({{ toPersianDigits(totalCount) }} قلم)
              </span>
            </div>

            <button
              type="button"
              aria-label="بستن سبد خرید"
              class="size-8 rounded-md text-ink-muted hover:text-ink hover:bg-surface-elevated inline-flex items-center justify-center cursor-pointer transition-colors"
              @click="emit('close')"
            >
              <X class="w-4 h-4" />
            </button>
          </div>

          <div class="flex-1 overflow-y-auto px-6 py-2">
            <CartEmptyState
              v-if="props.lines.length === 0"
              :active-sections="props.activeSections"
              @navigate="(p) => emit('navigate', p)"
            />

            <div v-else class="space-y-4">
              <div v-if="espressoLines.length > 0">
                <p
                  v-if="hasBothGroups"
                  class="text-[11px] font-semibold text-brass pt-3 pb-1 border-b border-hairline"
                >
                  اسپرسو فله
                </p>
                <div class="divide-y divide-hairline">
                  <CartItemRow
                    v-for="line in espressoLines"
                    :key="line.key"
                    :line="line"
                    @increment="emit('increment', $event)"
                    @decrement="emit('decrement', $event)"
                    @remove="emit('remove', $event)"
                  />
                </div>
              </div>

              <div v-if="catalogLines.length > 0">
                <p
                  v-if="hasBothGroups"
                  class="text-[11px] font-semibold text-brass pt-3 pb-1 border-b border-hairline"
                >
                  قهوه فوری و نوشیدنی‌ها
                </p>
                <div class="divide-y divide-hairline">
                  <CartItemRow
                    v-for="line in catalogLines"
                    :key="line.key"
                    :line="line"
                    @increment="emit('increment', $event)"
                    @decrement="emit('decrement', $event)"
                    @remove="emit('remove', $event)"
                  />
                </div>
              </div>

              <div
                v-if="props.suggestions.length > 0"
                class="pt-4 pb-2 border-t border-hairline space-y-2"
              >
                <span class="text-[11px] font-medium text-ink-muted block">
                  افزودنی‌های پیشنهادی
                </span>
                <div class="divide-y divide-hairline/70">
                  <div
                    v-for="sug in props.suggestions"
                    :key="sug.id"
                    class="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div class="min-w-0">
                      <p class="text-xs font-semibold text-ink-soft truncate">
                        {{ sug.title }}
                      </p>
                      <p class="text-[11px] text-ink-muted tabular-nums">
                        {{ formatPersianNumber(sug.price) }} تومان — {{ sug.unitLabel }}
                      </p>
                    </div>
                    <button
                      type="button"
                      class="shrink-0 h-7 px-2.5 rounded-md border border-hairline-strong hover:border-brass text-ink-soft hover:text-brass text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                      @click="emit('addSuggestion', sug)"
                    >
                      <Plus class="w-3 h-3" />
                      افزودن
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            v-if="props.lines.length > 0"
            class="px-6 py-5 border-t border-hairline bg-surface-sunken/75 space-y-4 shrink-0"
          >
            <div class="space-y-1.5 text-xs">
              <div
                v-if="discountAmount > 0"
                class="flex items-center justify-between text-emerald-400 tabular-nums"
              >
                <span>تخفیف اعمال‌شده</span>
                <span>−{{ formatPersianNumber(discountAmount) }} تومان</span>
              </div>
              <div class="flex items-baseline justify-between">
                <span class="font-medium text-ink-soft">جمع سبد خرید</span>
                <span class="text-lg font-black text-ink tabular-nums">
                  {{ formatPersianNumber(props.priceMetrics.finalPrice) }}
                  <span class="text-[11px] font-normal text-ink-muted mr-0.5">تومان</span>
                </span>
              </div>

              <div
                v-if="shippingStatus.freeShippingTarget"
                class="pt-1.5 space-y-1.5"
              >
                <div class="h-[3px] w-full bg-hairline overflow-hidden">
                  <div
                    :style="{ width: `${freeShippingProgressPct}%` }"
                    :class="[
                      'h-full transition-all duration-300',
                      shippingStatus.isFreeShipping ? 'bg-emerald-400' : 'bg-brass',
                    ]"
                  />
                </div>
                <p
                  v-if="shippingStatus.isFreeShipping"
                  class="text-[11px] font-medium text-emerald-400"
                >
                  این سفارش شامل ارسال رایگان است.
                </p>
                <p v-else class="text-[11px] text-ink-muted tabular-nums">
                  {{ formatPersianNumber(shippingStatus.remainingForFreeShipping) }} تومان تا ارسال رایگان (فعلاً: {{ POSTPAID_SHIPPING_LABEL }})
                </p>
              </div>
              <p v-else class="text-[11px] text-ink-muted">
                هزینه ارسال: {{ shippingStatus.shippingLabel }} — کد تخفیف در مرحله تسویه اعمال می‌شود.
              </p>
            </div>

            <BaseButton
              size="lg"
              class="w-full h-11 text-sm font-bold"
              @click="emit('checkout')"
            >
              <span>ادامه و تسویه حساب</span>
              <ArrowLeft class="w-4 h-4 mr-1" />
            </BaseButton>
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>
