<script setup lang="ts">
interface Props {
  variant: 'instant' | 'powders';
}

const props = defineProps<Props>();
</script>

<template>
  <div class="space-y-12" dir="rtl">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center pb-12 border-b border-hairline">
      <div
        :class="[
          'space-y-4',
          props.variant === 'instant' ? 'lg:col-span-7' : 'lg:col-span-7 lg:order-2',
        ]"
      >
        <BaseSkeleton class="h-3 w-28" />
        <BaseSkeleton class="h-11 w-2/3" />
        <BaseSkeleton class="h-4 w-4/5" />
        <BaseSkeleton class="h-4 w-3/4" />
        <div class="pt-4 flex gap-8">
          <BaseSkeleton class="h-9 w-24" />
          <BaseSkeleton class="h-9 w-24" />
          <BaseSkeleton class="h-9 w-24" />
        </div>
      </div>

      <div
        :class="[
          props.variant === 'instant' ? 'lg:col-span-5' : 'lg:col-span-5 lg:order-1',
        ]"
      >
        <BaseSkeleton class="aspect-[4/3] w-full rounded-xl" />
      </div>
    </div>

    <BaseSkeleton class="h-10 w-full" />

    <div v-if="props.variant === 'instant'" class="space-y-12">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-12 border-b border-hairline">
        <BaseSkeleton class="lg:col-span-6 aspect-[4/3] rounded-xl" />
        <div class="lg:col-span-6 space-y-4">
          <BaseSkeleton class="h-3 w-32" />
          <BaseSkeleton class="h-8 w-3/4" />
          <BaseSkeleton class="h-4 w-full" />
          <BaseSkeleton class="h-12 w-full" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
        <div v-for="i in 3" :key="i" class="space-y-4">
          <BaseSkeleton class="aspect-square w-full rounded-xl" />
          <BaseSkeleton class="h-4 w-1/3" />
          <BaseSkeleton class="h-5 w-3/4" />
          <BaseSkeleton class="h-10 w-full" />
        </div>
      </div>
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-x-14">
      <div
        v-for="i in 4"
        :key="i"
        class="py-7 border-b border-hairline flex flex-col sm:flex-row gap-5"
      >
        <BaseSkeleton class="w-full sm:w-32 aspect-[16/10] sm:aspect-square rounded-xl shrink-0" />
        <div class="flex-1 space-y-3">
          <BaseSkeleton class="h-3 w-28" />
          <BaseSkeleton class="h-5 w-2/3" />
          <BaseSkeleton class="h-12 w-full" />
          <BaseSkeleton class="h-9 w-full" />
        </div>
      </div>
    </div>
  </div>
</template>
