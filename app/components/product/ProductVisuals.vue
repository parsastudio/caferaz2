<script setup lang="ts">
import { Star, Flame, Truck, ShieldCheck } from 'lucide-vue-next';

interface Props {
  productName: string;
  heroCopy: SiteHeroContent;
  ratingLabel?: string | null;
  imageUrl?: string | null;
}

const props = withDefaults(defineProps<Props>(), {
  ratingLabel: null,
  imageUrl: null,
});

const imgError = ref(false);

watch(
  () => props.imageUrl,
  () => {
    imgError.value = false;
  },
);
</script>

<template>
  <div class="space-y-4">
    <div
      class="relative aspect-square rounded-2xl overflow-hidden bg-stone-900/90 border border-stone-800/90 shadow-2xl shadow-black/80 ring-1 ring-white/5"
    >
      <div
        v-if="ratingLabel"
        class="absolute top-4 right-4 z-10 bg-stone-950/80 border border-stone-800/80 text-gold-400 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 backdrop-blur-md shadow-sm"
      >
        <Star class="w-3.5 h-3.5 fill-gold-500 text-gold-500" />
        <span>{{ ratingLabel }}</span>
      </div>

      <img
        v-if="!imgError"
        :src="props.imageUrl || '/landing-page-main-pic.webp'"
        :alt="productName"
        width="800"
        height="800"
        class="w-full h-full object-cover"
        loading="eager"
        fetchpriority="high"
        @error="imgError = true"
      />
      <div
        v-else
        class="w-full h-full bg-gradient-to-br from-stone-900 to-stone-950 flex flex-col items-center justify-center text-stone-600 gap-2 p-6 text-center"
      >
        <Flame class="w-16 h-16 text-gold-500 animate-pulse" />
        <span class="text-stone-300 font-black text-lg mt-2">
          {{ productName }}
        </span>
        <span class="text-xs text-stone-500">
          {{ heroCopy.fallbackVisualText }}
        </span>
      </div>
    </div>

    <div
      class="grid grid-cols-3 gap-1.5 sm:gap-2 text-center bg-stone-900/30 p-2 sm:p-3 rounded-xl border border-stone-850/80"
    >
      <div class="flex flex-col items-center justify-center p-1">
        <Truck class="w-4 h-4 text-gold-500 mb-1" :stroke-width="1.5" />
        <span
          class="text-[10px] sm:text-[11px] font-bold text-stone-300 leading-tight"
        >
          {{ heroCopy.fastShippingText }}
        </span>
      </div>
      <div
        class="flex flex-col items-center justify-center p-1 border-x border-stone-800/80"
      >
        <ShieldCheck
          class="w-4 h-4 text-emerald-400 mb-1"
          :stroke-width="1.5"
        />
        <span
          class="text-[10px] sm:text-[11px] font-bold text-stone-300 leading-tight"
        >
          {{ heroCopy.qualityGuaranteeText }}
        </span>
      </div>
      <div class="flex flex-col items-center justify-center p-1">
        <ShieldCheck class="w-4 h-4 text-amber-500 mb-1" :stroke-width="1.5" />
        <span
          class="text-[10px] sm:text-[11px] font-bold text-stone-300 leading-tight"
        >
          {{ heroCopy.sealedPackageText }}
        </span>
      </div>
    </div>
  </div>
</template>
