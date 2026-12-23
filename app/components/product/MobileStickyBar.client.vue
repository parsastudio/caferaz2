<script setup lang="ts">
import { ShoppingBag } from 'lucide-vue-next';

interface Props {
  finalPrice: number;
  basePrice: number;
  isOutOfStock: boolean;
  productCopy: SiteProductContent;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: 'checkout'): void;
}>();

const isVisible = ref(false);

function handleScroll() {
  const distanceToBottom =
    document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
  isVisible.value = window.scrollY > 380 && distanceToBottom > 220;
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();
});

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll);
});

const hasDiscount = computed(() => props.finalPrice < props.basePrice);
</script>

<template>
  <Transition name="slide-up-spring">
    <div
      v-if="isVisible"
      class="fixed bottom-0 left-0 right-0 z-40 lg:hidden px-4 py-3 bg-canvas/95 backdrop-blur-md border-t border-hairline-strong"
      dir="rtl"
    >
      <div class="max-w-md mx-auto flex items-center justify-between gap-3">
        <div class="flex flex-col text-right">
          <span class="text-[10px] text-ink-muted font-medium">
            {{ productCopy.pricePayableLabel }}
          </span>
          <div class="flex items-baseline gap-1.5 tabular-nums">
            <span
              v-if="hasDiscount"
              class="text-[11px] text-ink-muted line-through"
            >
              {{ formatPersianNumber(basePrice) }}
            </span>
            <span class="text-base font-black text-ink">
              {{ formatPersianNumber(finalPrice) }}
              <span class="text-[10px] font-normal text-ink-muted">
                {{ productCopy.currency }}
              </span>
            </span>
          </div>
        </div>

        <BaseButton
          size="default"
          :disabled="isOutOfStock"
          class="px-5 shrink-0"
          @click="emit('checkout')"
        >
          <ShoppingBag class="w-4 h-4" :stroke-width="1.8" />
          <span>
            {{
              isOutOfStock
                ? productCopy.mobileOutOfStockButton
                : 'افزودن به سبد'
            }}
          </span>
        </BaseButton>
      </div>
    </div>
  </Transition>
</template>
