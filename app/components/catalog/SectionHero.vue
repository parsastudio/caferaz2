<script setup lang="ts">
import { Coffee } from 'lucide-vue-next';

interface Props {
  section: StoreSectionDto;
}

const props = defineProps<Props>();
const imgError = ref(false);

watch(
  () => props.section.coverImageUrl,
  () => {
    imgError.value = false;
  },
);
</script>

<template>
  <section
    class="relative overflow-hidden rounded-3xl border border-stone-800/80 bg-stone-900 min-h-[200px] sm:min-h-[260px] flex items-end"
    dir="rtl"
  >
    <img
      v-if="props.section.coverImageUrl && !imgError"
      :src="props.section.coverImageUrl"
      :alt="props.section.title"
      class="absolute inset-0 w-full h-full object-cover"
      loading="eager"
      @error="imgError = true"
    />
    <div
      v-else
      class="absolute inset-0 bg-gradient-to-br from-stone-900 via-stone-950 to-gold-950/30 flex items-center justify-end pl-10"
    >
      <Coffee class="w-44 h-44 text-gold-500/[0.06] -ml-6" :stroke-width="1" />
    </div>

    <div
      class="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/70 to-stone-950/20"
    />

    <div class="relative z-10 p-6 sm:p-10 max-w-2xl space-y-2.5 text-right">
      <span
        v-if="props.section.subtitle"
        class="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold bg-gold-500/15 text-gold-300 border border-gold-500/25 backdrop-blur-sm"
      >
        {{ props.section.subtitle }}
      </span>
      <h1 class="text-2xl sm:text-4xl font-black text-stone-50 tracking-tight">
        {{ props.section.title }}
      </h1>
      <p
        v-if="props.section.description"
        class="text-xs sm:text-sm text-stone-300 leading-relaxed"
      >
        {{ props.section.description }}
      </p>
    </div>
  </section>
</template>
