<script setup lang="ts">
interface Props {
  blends: EspressoBlendOptionDto[];
  blendProfile: BlendProfile;
  productCopy: SiteProductContent;
}

const props = defineProps<Props>();

const selectedBlend = defineModel<string>('selectedBlend', { required: true });
</script>

<template>
  <section class="pt-7 border-t border-hairline space-y-5">
    <div class="flex items-baseline gap-3">
      <span class="text-xs font-bold text-brass tabular-nums">۰۲</span>
      <h2 class="text-sm font-bold text-ink">
        {{ productCopy.blendStepTitle }}
      </h2>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      <button
        v-for="blend in props.blends"
        :key="blend.id"
        type="button"
        :aria-pressed="selectedBlend === blend.title"
        :class="[
          'p-3.5 rounded-lg border text-right transition-colors flex flex-col justify-between gap-1.5 cursor-pointer',
          selectedBlend === blend.title
            ? 'border-brass bg-brass/10 text-ink'
            : 'border-hairline bg-surface/50 hover:border-hairline-strong text-ink-soft',
        ]"
        @click="selectedBlend = blend.title"
      >
        <div class="flex items-center justify-between gap-2">
          <span
            :class="[
              'text-xs sm:text-[13px] font-bold',
              selectedBlend === blend.title ? 'text-ink' : 'text-ink-soft',
            ]"
          >
            {{ blend.title }}
          </span>
          <span
            :class="[
              'size-2 rounded-full shrink-0 transition-colors',
              selectedBlend === blend.title ? 'bg-brass' : 'bg-hairline-strong',
            ]"
            aria-hidden="true"
          />
        </div>
        <span class="text-[11px] text-ink-muted leading-relaxed">
          {{ blend.description }}
        </span>
      </button>
    </div>

    <div class="pt-4 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5">
        <span class="text-[11px] font-semibold text-ink-muted">
          {{ productCopy.blendProfileTitle }}
        </span>
        <Transition name="fade" mode="out-in">
          <span :key="blendProfile.label" class="text-xs font-semibold text-brass">
            {{ blendProfile.label }}
          </span>
        </Transition>
      </div>

      <div class="space-y-2">
        <div class="h-2.5 w-full bg-surface-sunken rounded-sm overflow-hidden flex" dir="rtl">
          <div
            v-if="blendProfile.robusta > 0"
            :style="{ width: `${blendProfile.robusta}%` }"
            class="h-full bg-ink-muted/45 transition-all duration-300"
          />
          <div
            v-if="blendProfile.arabica > 0"
            :style="{ width: `${blendProfile.arabica}%` }"
            class="h-full bg-brass transition-all duration-300"
          />
        </div>
        <div class="flex items-center justify-between text-[11px] text-ink-muted tabular-nums">
          <span>
            {{ productCopy.robustaLabel }}:
            <strong class="text-ink-soft font-semibold">{{ toPersianDigits(blendProfile.robusta) }}٪</strong>
          </span>
          <span>
            {{ productCopy.arabicaLabel }}:
            <strong class="text-brass font-semibold">{{ toPersianDigits(blendProfile.arabica) }}٪</strong>
          </span>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2">
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="text-ink-muted">{{ productCopy.caffeineLabel }}</span>
            <span class="text-ink font-semibold tabular-nums">
              {{ toPersianDigits(blendProfile.caffeine) }}٪
            </span>
          </div>
          <div
            class="h-[3px] w-full bg-hairline overflow-hidden"
            role="progressbar"
            :aria-label="productCopy.caffeineLabel"
            :aria-valuenow="blendProfile.caffeine"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div
              :style="{ width: `${blendProfile.caffeine}%` }"
              class="h-full bg-brass transition-all duration-300"
            />
          </div>
        </div>

        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="text-ink-muted">{{ productCopy.bodyLabel }}</span>
            <span class="text-ink font-semibold tabular-nums">
              {{ toPersianDigits(blendProfile.body) }}٪
            </span>
          </div>
          <div
            class="h-[3px] w-full bg-hairline overflow-hidden"
            role="progressbar"
            :aria-label="productCopy.bodyLabel"
            :aria-valuenow="blendProfile.body"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div
              :style="{ width: `${blendProfile.body}%` }"
              class="h-full bg-paper transition-all duration-300"
            />
          </div>
        </div>

        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="text-ink-muted">{{ productCopy.aromaLabel }}</span>
            <span class="text-ink font-semibold tabular-nums">
              {{ toPersianDigits(blendProfile.aroma) }}٪
            </span>
          </div>
          <div
            class="h-[3px] w-full bg-hairline overflow-hidden"
            role="progressbar"
            :aria-label="productCopy.aromaLabel"
            :aria-valuenow="blendProfile.aroma"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div
              :style="{ width: `${blendProfile.aroma}%` }"
              class="h-full bg-brass/75 transition-all duration-300"
            />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
