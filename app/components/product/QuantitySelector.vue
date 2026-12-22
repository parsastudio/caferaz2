<script setup lang="ts">
import { Flame, Plus, X, PackageCheck } from 'lucide-vue-next';

interface Props {
  remainingStockCount: number;
  productCopy: SiteProductContent;
  draftPacks?: CustomizerDraftPack[];
}

const props = withDefaults(defineProps<Props>(), {
  draftPacks: () => [],
});

const quantity = defineModel<number>('quantity', { required: true });

const emit = defineEmits<{
  (e: 'addDifferentPack'): void;
  (e: 'removeDraftPack', id: string): void;
}>();

function decrement() {
  if (quantity.value > 1) {
    quantity.value -= 1;
  }
}

function increment() {
  if (quantity.value < props.remainingStockCount) {
    quantity.value += 1;
  }
}
</script>

<template>
  <div
    class="p-4 bg-stone-900/25 rounded-2xl border border-stone-800/80 shadow-sm space-y-3.5"
  >
    <!-- نمایش بسته‌های قبلی در صورت چندبسته‌ای بودن سفارش -->
    <Transition name="fade">
      <div
        v-if="draftPacks.length > 0"
        class="space-y-2 pb-3 border-b border-stone-800/70"
      >
        <div class="flex items-center justify-between">
          <span
            class="text-[11px] font-black text-gold-400 flex items-center gap-1.5"
          >
            <PackageCheck class="w-3.5 h-3.5 text-gold-500" />
            {{ productCopy.multiPackAddedHeader }}
          </span>
          <span class="text-[10px] text-stone-400">
            {{ productCopy.multiPackNextHint }}
          </span>
        </div>

        <div class="flex flex-wrap gap-2">
          <div
            v-for="(pack, index) in draftPacks"
            :key="pack.id"
            class="flex items-center gap-2 bg-stone-950/90 border border-gold-500/30 text-stone-200 px-3 py-1.5 rounded-xl text-xs"
          >
            <span
              class="w-4 h-4 rounded-md bg-gold-500/15 text-gold-400 text-[10px] font-black flex items-center justify-center font-sans"
            >
              {{ toPersianDigits(index + 1) }}
            </span>
            <div class="flex flex-wrap items-center gap-1 font-bold text-[11px]">
              <span class="text-gold-400 font-sans">
                {{ formatPersianNumber(pack.weightGrams) }}
                {{ productCopy.customWeightUnit }}
              </span>
              <span v-if="pack.quantity > 1" class="text-stone-400 font-sans">
                (×{{ toPersianDigits(pack.quantity) }})
              </span>
              <span class="text-stone-600">•</span>
              <span>{{ pack.blend }}</span>
              <span class="text-stone-600">•</span>
              <span class="text-stone-400 text-[10px]">{{ pack.grind }}</span>
            </div>
            <button
              type="button"
              class="p-0.5 text-stone-500 hover:text-red-400 transition-colors cursor-pointer mr-1"
              :title="productCopy.removePackTitle"
              @click="emit('removeDraftPack', pack.id)"
            >
              <X class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <div
      class="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
    >
      <div class="space-y-1">
        <span class="text-sm font-black text-stone-300 flex items-center gap-2">
          <span
            class="w-5 h-5 rounded-md bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center text-xs font-black shrink-0"
          >
            ۴
          </span>
          <span>
            {{
              draftPacks.length > 0
                ? `${productCopy.nextPackStepPrefix} ${toPersianDigits(draftPacks.length + 1)} ${productCopy.nextPackStepSuffix}`
                : productCopy.quantityStepTitle
            }}
          </span>
        </span>
        <span
          v-if="remainingStockCount > 0 && remainingStockCount <= 5"
          class="text-xs text-amber-400 font-bold flex items-center gap-1.5"
        >
          <Flame class="w-3.5 h-3.5 text-amber-500" />
          {{ productCopy.stockWarningText }}
        </span>
        <span v-else class="text-[11px] text-stone-500 block">
          {{ productCopy.multiPackSubHint }}
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-2.5 self-end sm:self-auto">
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="کاهش تعداد"
            :disabled="quantity <= 1"
            class="w-9 h-9 rounded-lg bg-stone-950 border border-stone-800/80 hover:border-stone-700 hover:text-stone-100 flex items-center justify-center font-bold text-base text-stone-300 disabled:opacity-35 transition-colors cursor-pointer"
            @click="decrement"
          >
            -
          </button>
          <span
            class="w-8 text-center font-bold text-sm text-stone-100 font-sans tabular-nums"
          >
            {{ toPersianDigits(quantity) }}
          </span>
          <button
            type="button"
            aria-label="افزایش تعداد"
            :disabled="quantity >= remainingStockCount"
            class="w-9 h-9 rounded-lg bg-stone-950 border border-stone-800/80 hover:border-stone-700 hover:text-stone-100 flex items-center justify-center font-bold text-base text-stone-300 disabled:opacity-35 transition-colors cursor-pointer"
            @click="increment"
          >
            +
          </button>
        </div>

        <button
          type="button"
          :disabled="remainingStockCount <= 1"
          class="h-9 px-3 rounded-xl border border-gold-500/30 bg-gold-500/10 hover:bg-gold-500/20 text-gold-400 text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
          @click="emit('addDifferentPack')"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>{{ productCopy.addDifferentPackButton }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
