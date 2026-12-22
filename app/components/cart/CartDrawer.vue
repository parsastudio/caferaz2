<script setup lang="ts">
import { X, ShoppingBag, ArrowLeft, Plus, Sparkles } from 'lucide-vue-next';
import type { DetailedCartLine } from '~/composables/useCart';

interface Props {
  open: boolean;
  lines: DetailedCartLine[];
  priceMetrics: AdvancedPriceMetrics;
  activeSections: StoreSectionDto[];
  suggestions?: CatalogItemDto[];
}

const props = withDefaults(defineProps<Props>(), {
  suggestions: () => [],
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

const hasDiscount = computed(
  () => props.priceMetrics.finalPrice < props.priceMetrics.basePrice,
);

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
          class="fixed inset-0 bg-black/70 backdrop-blur-xs"
          @click="emit('close')"
        />

        <div
          role="dialog"
          aria-modal="true"
          aria-label="سبد خرید"
          class="relative z-10 w-full sm:max-w-md max-h-[88dvh] sm:max-h-screen sm:h-full bg-stone-900 border-t sm:border-t-0 sm:border-r border-stone-800 rounded-t-3xl sm:rounded-none shadow-2xl shadow-black/90 flex flex-col"
        >
          <!-- دستگیره موبایل -->
          <div class="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
            <span class="w-10 h-1 rounded-full bg-stone-700" />
          </div>

          <!-- هدر کشو -->
          <div class="px-5 py-4 border-b border-stone-800/80 flex items-center justify-between shrink-0">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-gold-500/10 border border-gold-500/20 text-gold-400 flex items-center justify-center">
                <ShoppingBag class="w-4.5 h-4.5" />
              </div>
              <div>
                <h2 class="text-sm font-black text-stone-100">سبد خرید شما</h2>
                <p class="text-[10px] text-stone-400 font-sans">
                  {{ toPersianDigits(props.lines.reduce((s, l) => s + l.quantity, 0)) }} قلم انتخاب‌شده
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="بستن سبد خرید"
              class="p-2 rounded-xl text-stone-400 hover:text-stone-100 hover:bg-stone-850 cursor-pointer transition-colors"
              @click="emit('close')"
            >
              <X class="w-4.5 h-4.5" />
            </button>
          </div>

          <!-- لیست اقلام -->
          <div class="flex-1 overflow-y-auto p-4 space-y-3">
            <CartEmptyState
              v-if="props.lines.length === 0"
              :active-sections="props.activeSections"
              @navigate="(p) => emit('navigate', p)"
            />

            <template v-else>
              <CartItemRow
                v-for="line in props.lines"
                :key="line.key"
                :line="line"
                @increment="emit('increment', $event)"
                @decrement="emit('decrement', $event)"
                @remove="emit('remove', $event)"
              />

              <!-- پیشنهاد سریع کنار سفارش -->
              <div
                v-if="props.suggestions.length > 0"
                class="pt-3 mt-3 border-t border-stone-800/70 space-y-2.5"
              >
                <span class="text-[11px] font-bold text-stone-400 flex items-center gap-1.5">
                  <Sparkles class="w-3.5 h-3.5 text-gold-500" />
                  کنار سفارشتان این‌ها هم پرطرفدارند:
                </span>
                <div class="space-y-2">
                  <div
                    v-for="sug in props.suggestions"
                    :key="sug.id"
                    class="flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-stone-950/40 border border-stone-850"
                  >
                    <div class="min-w-0">
                      <p class="text-[11px] font-bold text-stone-200 truncate">
                        {{ sug.title }}
                      </p>
                      <p class="text-[10px] text-gold-400 font-sans font-bold">
                        {{ formatPersianNumber(sug.price) }} تومان • {{ sug.unitLabel }}
                      </p>
                    </div>
                    <button
                      type="button"
                      class="shrink-0 h-8 px-2.5 rounded-xl bg-gold-500/10 hover:bg-gold-500 text-gold-400 hover:text-stone-950 border border-gold-500/30 text-[10px] font-black flex items-center gap-1 cursor-pointer transition-all"
                      @click="emit('addSuggestion', sug)"
                    >
                      <Plus class="w-3 h-3" />
                      افزودن
                    </button>
                  </div>
                </div>
              </div>
            </template>
          </div>

          <!-- فوتر و دکمه تسویه -->
          <div
            v-if="props.lines.length > 0"
            class="p-4 sm:p-5 border-t border-stone-800 bg-stone-950/60 space-y-3 shrink-0"
          >
            <div class="space-y-1.5 text-xs">
              <div
                v-if="hasDiscount"
                class="flex items-center justify-between text-stone-400"
              >
                <span>جمع کل قبل از تخفیف:</span>
                <span class="line-through font-sans">
                  {{ formatPersianNumber(props.priceMetrics.basePrice) }} تومان
                </span>
              </div>
              <div class="flex items-center justify-between">
                <span class="font-bold text-stone-300">جمع سبد (بدون ارسال):</span>
                <span class="text-base font-black text-gold-400 font-sans tabular-nums">
                  {{ formatPersianNumber(props.priceMetrics.finalPrice) }}
                  <span class="text-[11px] font-bold text-stone-400">تومان</span>
                </span>
              </div>
              <p class="text-[10px] text-stone-500">
                هزینه ارسال تهران یا سایر شهرها و کد تخفیف در مرحله بعد محاسبه می‌شود.
              </p>
            </div>

            <BaseButton
              class="w-full py-6 text-xs sm:text-sm font-black rounded-2xl shadow-lg shadow-gold-500/10"
              @click="emit('checkout')"
            >
              <span>ادامه و تسویه حساب</span>
              <ArrowLeft class="w-4 h-4 mr-1.5" />
            </BaseButton>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
