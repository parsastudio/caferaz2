<script setup lang="ts">
import {
  Coins,
  MapPin,
  Sliders,
  Coffee,
  HelpCircle,
} from 'lucide-vue-next';
import {
  DEFAULT_SITE_CONTENT,
  type SiteWhyUsContent,
} from '~/domain/content.schema';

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
    class="w-full max-w-7xl mx-auto px-4 py-10 sm:py-16 text-right"
    dir="rtl"
  >
    <div class="text-center md:text-right max-w-2xl mb-8 sm:mb-12">
      <span
        class="text-[10px] bg-gold-500/10 border border-gold-500/20 text-gold-400 px-3 py-1 rounded-full font-black tracking-widest uppercase"
      >
        {{ content.badge }}
      </span>
      <h2 class="text-xl md:text-3xl font-black text-stone-100 mt-2.5 sm:mt-3">
        {{ content.title }}
      </h2>
      <p
        class="text-xs md:text-sm text-stone-400 leading-relaxed mt-1.5 sm:mt-2"
      >
        {{ content.description }}
      </p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
      <div
        v-for="usp in content.items"
        :key="usp.id"
        class="bg-stone-900/25 border border-stone-850/80 hover:border-stone-700/80 p-5 rounded-2xl transition-all duration-200 group flex flex-col justify-between shadow-sm"
      >
        <div class="space-y-3.5">
          <div
            class="w-10 h-10 rounded-xl bg-gold-500/10 border border-gold-500/20 text-gold-400 flex items-center justify-center group-hover:border-gold-500/40 transition-all"
          >
            <component
              :is="resolveIcon(usp.icon)"
              class="w-4 h-4"
              :stroke-width="1.75"
            />
          </div>
          <div class="space-y-1.5">
            <h3
              class="text-sm font-black text-stone-200 group-hover:text-gold-400 transition-colors"
            >
              {{ usp.title }}
            </h3>
            <p class="text-xs text-stone-400 leading-relaxed">
              {{ usp.description }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
