<script setup lang="ts">
import { ShoppingBag, Sparkles } from 'lucide-vue-next';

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
      class="fixed bottom-0 left-0 right-0 z-40 lg:hidden p-3.5 bg-stone-950/95 backdrop-blur-xl border-t border-gold-500/20 shadow-2xl shadow-black/80"
      dir="rtl"
    >
      <div class="max-w-md mx-auto flex items-center justify-between gap-3">
        <div class="flex flex-col text-right">
          <span
            class="text-[10px] text-stone-400 font-bold flex items-center gap-1"
          >
            <Sparkles class="w-3 h-3 text-gold-500" />
            {{ productCopy.pricePayableLabel }}
          </span>
          <div class="flex items-center gap-1.5">
            <span
              v-if="hasDiscount"
              class="text-[10px] text-stone-500 line-through font-sans"
            >
              {{ formatPersianNumber(basePrice) }}
            </span>
            <span class="text-base font-black text-gold-400 font-sans">
              {{ formatPersianNumber(finalPrice) }}
              <span class="text-[10px] font-bold text-stone-300">
                {{ productCopy.currency }}
              </span>
            </span>
          </div>
        </div>

        <BaseButton
          :disabled="isOutOfStock"
          class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-black px-5 py-2.5 rounded-xl text-xs shadow-lg shadow-gold-500/10 flex items-center gap-1.5 shrink-0"
          @click="emit('checkout')"
        >
          <ShoppingBag class="w-4 h-4" />
          {{
            isOutOfStock
              ? productCopy.mobileOutOfStockButton
              : productCopy.mobileQuickOrderButton
          }}
        </BaseButton>
      </div>
    </div>
  </Transition>
</template>
