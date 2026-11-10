<script setup lang="ts">
import { ChevronDown, HelpCircle } from 'lucide-vue-next';
import {
  DEFAULT_SITE_CONTENT,
  type SiteFaqHeader,
} from '~/domain/content.schema';
import type { FaqItem } from '~/domain/faq.schema';

interface Props {
  header?: SiteFaqHeader;
  faqs?: FaqItem[];
}

withDefaults(defineProps<Props>(), {
  header: () => DEFAULT_SITE_CONTENT.faqHeader,
  faqs: () => [],
});

const activeIndex = ref<number | null>(null);

function toggleAccordion(index: number) {
  activeIndex.value = activeIndex.value === index ? null : index;
}
</script>

<template>
  <section
    v-if="faqs && faqs.length > 0"
    id="faq"
    class="w-full max-w-4xl mx-auto px-4 py-10 sm:py-16 text-right"
    dir="rtl"
  >
    <div class="text-center mb-8 sm:mb-12">
      <span
        class="text-[10px] bg-gold-500/10 border border-gold-500/20 text-gold-400 px-3 py-1 rounded-full font-black tracking-widest uppercase"
      >
        {{ header.badge }}
      </span>
      <h2 class="text-xl md:text-3xl font-black text-stone-100 mt-3">
        {{ header.title }}
      </h2>
      <p class="text-xs md:text-sm text-stone-400 leading-relaxed mt-2">
        {{ header.description }}
      </p>
    </div>

    <div class="space-y-3">
      <div
        v-for="(faq, index) in faqs"
        :key="faq.id"
        class="border border-stone-900/80 bg-stone-900/10 rounded-2xl overflow-hidden transition-colors duration-200"
      >
        <button
          type="button"
          class="w-full flex items-center justify-between p-4 sm:p-5 text-right font-bold text-xs sm:text-sm text-stone-200 hover:text-gold-400 focus:outline-none cursor-pointer transition-colors gap-2"
          :aria-expanded="activeIndex === index"
          @click="toggleAccordion(index)"
        >
          <span class="flex items-center gap-2.5 sm:gap-3 text-right">
            <HelpCircle
              class="w-4 h-4 text-gold-500 shrink-0 mt-0.5 sm:mt-0"
            />
            <span>{{ faq.question }}</span>
          </span>
          <ChevronDown
            :class="[
              'w-4 h-4 text-stone-500 transition-transform duration-300 shrink-0',
              activeIndex === index
                ? 'rotate-180 text-gold-500'
                : '',
            ]"
          />
        </button>

        <div
          :class="[
            'grid transition-all duration-300 ease-in-out',
            activeIndex === index
              ? 'grid-rows-[1fr] opacity-100'
              : 'grid-rows-[0fr] opacity-0',
          ]"
        >
          <div class="overflow-hidden">
            <div
              class="px-4 pb-4 pt-1 sm:px-5 sm:pb-5 text-xs sm:text-sm text-stone-400 leading-relaxed border-t border-stone-950/20 pr-7 sm:mr-7"
            >
              {{ faq.answer }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
