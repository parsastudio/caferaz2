<script setup lang="ts">
import {
  Coins,
  MapPin,
  Sliders,
  Coffee,
  HelpCircle,
} from 'lucide-vue-next';

interface Props {
  content?: SiteWhyUsContent;
}

withDefaults(defineProps<Props>(), {
  content: () => DEFAULT_SITE_CONTENT.whyUs,
});

const iconMap: Record<string, Component> = {
  Coins,
  MapPin,
  Sliders,
  Coffee,
};

function resolveIcon(name: string): Component {
  return iconMap[name] || HelpCircle;
}
</script>

<template>
  <section
    class="w-full max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 border-t border-hairline text-right"
    dir="rtl"
  >
    <div class="max-w-xl mb-12 sm:mb-14 space-y-3">
      <div class="flex items-center gap-3 text-[11px] font-semibold text-brass">
        <span class="w-6 h-px bg-brass/70" aria-hidden="true" />
        <span>{{ content.badge }}</span>
      </div>
      <h2 class="text-2xl sm:text-3xl font-black text-ink">
        {{ content.title }}
      </h2>
      <p class="text-xs sm:text-sm text-ink-muted leading-7">
        {{ content.description }}
      </p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
      <div
        v-for="(usp, idx) in content.items"
        :key="usp.id"
        class="pt-5 border-t border-hairline-strong/80 space-y-3.5"
      >
        <div class="flex items-center justify-between">
          <span class="text-2xl font-black text-ink-muted/35 tabular-nums leading-none">
            {{ formatMenuIndex(idx) }}
          </span>
          <component
            :is="resolveIcon(usp.icon)"
            class="w-4 h-4 text-brass"
            :stroke-width="1.6"
          />
        </div>
        <h3 class="text-sm font-bold text-ink">
          {{ usp.title }}
        </h3>
        <p class="text-xs text-ink-muted leading-7">
          {{ usp.description }}
        </p>
      </div>
    </div>
  </section>
</template>
