<script setup lang="ts">
interface Props {
  grinds: EspressoGrindOptionDto[];
  productCopy: SiteProductContent;
}

const props = defineProps<Props>();

const selectedGrind = defineModel<string>('selectedGrind', { required: true });
</script>

<template>
  <section class="pt-7 border-t border-hairline space-y-4">
    <div class="flex items-baseline gap-3">
      <span class="text-xs font-bold text-brass tabular-nums">۰۳</span>
      <h2 class="text-sm font-bold text-ink">
        {{ productCopy.grindStepTitle }}
      </h2>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
      <button
        v-for="grind in props.grinds"
        :key="grind.id"
        type="button"
        :aria-pressed="selectedGrind === grind.title"
        :class="[
          'p-3 rounded-lg border text-right transition-colors flex flex-col justify-between gap-1 cursor-pointer',
          selectedGrind === grind.title
            ? 'border-brass bg-brass/10 text-ink'
            : 'border-hairline bg-surface/50 hover:border-hairline-strong text-ink-soft',
        ]"
        @click="selectedGrind = grind.title"
      >
        <span
          :class="[
            'text-xs font-bold leading-relaxed',
            selectedGrind === grind.title ? 'text-ink' : 'text-ink-soft',
          ]"
        >
          {{ grind.title }}
        </span>
        <span class="text-[11px] text-ink-muted leading-normal">
          {{ grind.description }}
        </span>
      </button>
    </div>
  </section>
</template>
