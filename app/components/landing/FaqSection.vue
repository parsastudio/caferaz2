<script setup lang="ts">
import { Plus, Minus } from 'lucide-vue-next';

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
    class="w-full max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-right"
    dir="rtl"
  >
    <div class="mb-10 sm:mb-12 space-y-2.5">
      <div class="flex items-center gap-3 text-[11px] font-semibold text-brass">
        <span class="w-6 h-px bg-brass/70" aria-hidden="true" />
        <span>{{ header.badge }}</span>
      </div>
      <h2 class="text-2xl sm:text-3xl font-black text-ink">
        {{ header.title }}
      </h2>
      <p class="text-xs sm:text-sm text-ink-muted leading-7 max-w-xl">
        {{ header.description }}
      </p>
    </div>

    <div class="divide-y divide-hairline border-y border-hairline">
      <div v-for="(faq, index) in faqs" :key="faq.id">
        <button
          type="button"
          class="w-full flex items-center justify-between py-5 text-right font-bold text-sm text-ink-soft hover:text-ink focus:outline-none cursor-pointer transition-colors gap-4"
          :aria-expanded="activeIndex === index"
          @click="toggleAccordion(index)"
        >
          <span class="flex items-baseline gap-3.5 text-right">
            <span class="text-[11px] font-semibold text-brass/80 tabular-nums shrink-0">
              {{ formatMenuIndex(index) }}
            </span>
            <span>{{ faq.question }}</span>
          </span>
          <Minus
            v-if="activeIndex === index"
            class="w-4 h-4 text-brass shrink-0"
            :stroke-width="1.75"
          />
          <Plus
            v-else
            class="w-4 h-4 text-ink-muted shrink-0"
            :stroke-width="1.75"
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
            <div class="pb-6 pr-8 text-xs sm:text-sm text-ink-muted leading-7 max-w-2xl">
              {{ faq.answer }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
