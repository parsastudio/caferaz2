<script setup lang="ts">
import { Percent, Zap, Coffee, Sparkles } from 'lucide-vue-next';

interface Props {
  blends: EspressoBlendOptionDto[];
  blendProfile: BlendProfile;
  productCopy: SiteProductContent;
}

const props = defineProps<Props>();

const selectedBlend = defineModel<string>('selectedBlend', { required: true });
</script>

<template>
  <div class="space-y-4">
    <label class="text-sm font-black text-stone-300 flex items-center gap-2">
      <span
        class="w-5 h-5 rounded-md bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center text-xs font-black"
      >
        ۲
      </span>
      {{ productCopy.blendStepTitle }}
    </label>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
      <button
        v-for="blend in props.blends"
        :key="blend.id"
        type="button"
        :aria-pressed="selectedBlend === blend.title"
        :class="[
          'p-3.5 rounded-xl border text-right transition-all duration-200 flex flex-col justify-between gap-1 cursor-pointer relative overflow-hidden',
          selectedBlend === blend.title
            ? 'border-gold-500 bg-gold-500/10 text-gold-400 shadow-sm ring-1 ring-gold-500/25'
            : 'border-stone-800/80 bg-stone-900/30 hover:border-stone-700 text-stone-300',
        ]"
        @click="selectedBlend = blend.title"
      >
        <span class="text-xs font-bold block z-10">{{ blend.title }}</span>
        <span class="text-[11px] text-stone-500 leading-normal z-10">
          {{ blend.description }}
        </span>
        <span
          v-if="selectedBlend === blend.title"
          class="absolute inset-0 bg-gold-500/5 pointer-events-none transition-opacity duration-200"
        />
      </button>
    </div>

    <div
      class="p-3.5 sm:p-5 bg-stone-900/25 border border-stone-800/60 rounded-2xl space-y-3.5 sm:space-y-4"
    >
      <div
        class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
      >
        <span
          class="text-xs font-bold text-stone-300 flex items-center gap-1.5"
        >
          <Percent class="w-4 h-4 text-gold-500 shrink-0" />
          {{ productCopy.blendProfileTitle }}
        </span>
        <Transition name="fade" mode="out-in">
          <span
            :key="blendProfile.label"
            class="text-[10px] sm:text-[11px] font-bold text-gold-400 bg-gold-500/10 px-2.5 py-1 rounded-full w-fit max-w-full leading-normal"
          >
            {{ blendProfile.label }}
          </span>
        </Transition>
      </div>

      <div class="space-y-3 sm:space-y-4">
        <div
          class="h-5 w-full bg-stone-950 rounded-full overflow-hidden flex border border-stone-800 p-[2px]"
          dir="rtl"
        >
          <div
            v-if="blendProfile.robusta > 0"
            :style="{ width: `${blendProfile.robusta}%` }"
            :class="[
              'h-full bg-gradient-to-l from-stone-800 to-stone-700 flex items-center justify-center relative text-center min-w-0 transition-all duration-300',
              blendProfile.arabica === 0 ? 'rounded-full' : 'rounded-r-full',
            ]"
          >
            <span
              v-if="blendProfile.robusta >= 18"
              class="text-[9px] font-black text-stone-300 px-1 truncate select-none font-sans"
            >
              {{ toPersianDigits(blendProfile.robusta) }}٪
              {{ productCopy.robustaLabel }}
            </span>
          </div>
          <div
            v-if="blendProfile.arabica > 0"
            :style="{ width: `${blendProfile.arabica}%` }"
            :class="[
              'h-full bg-gradient-to-r from-gold-500 to-gold-400 flex items-center justify-center relative text-center min-w-0 transition-all duration-300',
              blendProfile.robusta === 0 ? 'rounded-full' : 'rounded-l-full',
            ]"
          >
            <span
              v-if="blendProfile.arabica >= 18"
              class="text-[9px] font-black text-stone-950 px-1 truncate select-none font-sans"
            >
              {{ toPersianDigits(blendProfile.arabica) }}٪
              {{ productCopy.arabicaLabel }}
            </span>
          </div>
        </div>

        <div
          class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 pt-3 border-t border-stone-800/50"
        >
          <div class="space-y-1.5">
            <span
              class="text-[10px] text-stone-400 font-bold flex items-center justify-between gap-1"
            >
              <span class="flex items-center gap-1">
                <Zap class="w-3.5 h-3.5 text-gold-500 shrink-0" />
                {{ productCopy.caffeineLabel }}
              </span>
              <span class="text-gold-400 font-black text-[10px] font-sans">
                {{ toPersianDigits(blendProfile.caffeine) }}٪
              </span>
            </span>
            <div
              class="h-2 w-full bg-stone-950 rounded-full overflow-hidden"
              role="progressbar"
              :aria-label="productCopy.caffeineLabel"
              :aria-valuenow="blendProfile.caffeine"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div
                :style="{ width: `${blendProfile.caffeine}%` }"
                class="h-full bg-gold-500 transition-all duration-300"
              />
            </div>
          </div>

          <div class="space-y-1.5">
            <span
              class="text-[10px] text-stone-400 font-bold flex items-center justify-between gap-1"
            >
              <span class="flex items-center gap-1">
                <Coffee class="w-3.5 h-3.5 text-stone-400 shrink-0" />
                {{ productCopy.bodyLabel }}
              </span>
              <span class="text-stone-300 font-black text-[10px] font-sans">
                {{ toPersianDigits(blendProfile.body) }}٪
              </span>
            </span>
            <div
              class="h-2 w-full bg-stone-950 rounded-full overflow-hidden"
              role="progressbar"
              :aria-label="productCopy.bodyLabel"
              :aria-valuenow="blendProfile.body"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div
                :style="{ width: `${blendProfile.body}%` }"
                class="h-full bg-stone-50 transition-all duration-300"
              />
            </div>
          </div>

          <div class="space-y-1.5">
            <span
              class="text-[10px] text-stone-400 font-bold flex items-center justify-between gap-1"
            >
              <span class="flex items-center gap-1">
                <Sparkles class="w-3.5 h-3.5 text-gold-400 shrink-0" />
                {{ productCopy.aromaLabel }}
              </span>
              <span class="text-gold-300 font-black text-[10px] font-sans">
                {{ toPersianDigits(blendProfile.aroma) }}٪
              </span>
            </span>
            <div
              class="h-2 w-full bg-stone-950 rounded-full overflow-hidden"
              role="progressbar"
              :aria-label="productCopy.aromaLabel"
              :aria-valuenow="blendProfile.aroma"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div
                :style="{ width: `${blendProfile.aroma}%` }"
                class="h-full bg-gold-400 transition-all duration-300"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
