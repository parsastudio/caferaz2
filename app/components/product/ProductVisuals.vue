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

const activeSrc = computed(() => props.imageUrl || '/landing-page-main-pic.webp');
const failedUrls = ref<Record<string, boolean>>({});
const imgError = computed(() => Boolean(failedUrls.value[activeSrc.value]));

function markFailed() {
  failedUrls.value = { ...failedUrls.value, [activeSrc.value]: true };
}
</script>

<template>
  <div class="space-y-4">
    <div class="relative aspect-square rounded-xl overflow-hidden bg-surface">
      <div
        v-if="ratingLabel"
        class="absolute top-4 right-4 z-10 bg-paper/95 text-paper-ink px-2.5 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1.5 shadow-sm tabular-nums"
      >
        <Star class="w-3 h-3 fill-paper-ink text-paper-ink" />
        <span>{{ ratingLabel }}</span>
      </div>

      <img
        v-if="!imgError"
        :src="activeSrc"
        :alt="productName"
        width="800"
        height="800"
        class="w-full h-full object-cover"
        loading="eager"
        fetchpriority="high"
        @error="markFailed"
      />
      <div
        v-else
        class="w-full h-full bg-paper text-paper-ink flex flex-col justify-between p-8"
      >
        <div class="flex items-center justify-between text-[11px] font-bold border-b border-paper-ink/15 pb-3">
          <span>برشته‌کاری کافه راز</span>
          <span>ESPRESSO / 01</span>
        </div>
        <div class="space-y-2">
          <Flame class="w-7 h-7 text-paper-ink/60" :stroke-width="1.5" />
          <p class="text-2xl font-black leading-snug">{{ productName }}</p>
          <p class="text-xs text-paper-ink/65">{{ heroCopy.fallbackVisualText }}</p>
        </div>
        <div class="text-[11px] font-semibold border-t border-paper-ink/15 pt-3 text-paper-ink/70">
          ترکیب و آسیاب اختصاصی پیش از ارسال
        </div>
      </div>
    </div>

    <div class="grid grid-cols-3 border-y border-hairline divide-x divide-x-reverse divide-hairline py-3.5 text-center">
      <div class="flex flex-col items-center justify-center px-2 gap-1.5">
        <Truck class="w-4 h-4 text-brass" :stroke-width="1.5" />
        <span class="text-[10px] sm:text-[11px] font-medium text-ink-soft leading-tight">
          {{ heroCopy.fastShippingText }}
        </span>
      </div>
      <div class="flex flex-col items-center justify-center px-2 gap-1.5">
        <ShieldCheck class="w-4 h-4 text-emerald-400" :stroke-width="1.5" />
        <span class="text-[10px] sm:text-[11px] font-medium text-ink-soft leading-tight">
          {{ heroCopy.qualityGuaranteeText }}
        </span>
      </div>
      <div class="flex flex-col items-center justify-center px-2 gap-1.5">
        <ShieldCheck class="w-4 h-4 text-ink-muted" :stroke-width="1.5" />
        <span class="text-[10px] sm:text-[11px] font-medium text-ink-soft leading-tight">
          {{ heroCopy.sealedPackageText }}
        </span>
      </div>
    </div>
  </div>
</template>
