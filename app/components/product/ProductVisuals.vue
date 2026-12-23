<script setup lang="ts">
import { Star, Image as ImageIcon, Truck, ShieldCheck } from 'lucide-vue-next';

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
        class="w-full h-full bg-surface border border-hairline rounded-xl flex flex-col items-center justify-center gap-3 p-8 text-center text-ink-muted/45"
      >
        <ImageIcon class="w-10 h-10" :stroke-width="1.2" />
        <span class="text-xs text-ink-muted/70">
          {{ heroCopy.fallbackVisualText }}
        </span>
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
