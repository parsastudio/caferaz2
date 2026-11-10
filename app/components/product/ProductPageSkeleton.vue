<template>
  <div class="w-full max-w-7xl mx-auto px-4 py-12" dir="rtl">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div class="lg:col-span-5 space-y-6">
        <UiBaseSkeleton class="aspect-square w-full rounded-3xl" />
        <div class="grid grid-cols-3 gap-2">
          <UiBaseSkeleton class="h-16 rounded-2xl" />
          <UiBaseSkeleton class="h-16 rounded-2xl" />
          <UiBaseSkeleton class="h-16 rounded-2xl" />
        </div>
      </div>

      <div class="lg:col-span-7 space-y-8 lg:pl-2">
        <div class="space-y-3">
          <UiBaseSkeleton class="h-9 w-3/4 rounded-xl" />
          <UiBaseSkeleton class="h-4 w-full rounded-lg" />
          <UiBaseSkeleton class="h-4 w-5/6 rounded-lg" />
        </div>

        <div class="space-y-3.5">
          <UiBaseSkeleton class="h-5 w-40 rounded-lg" />
          <div class="flex flex-wrap gap-2.5">
            <UiBaseSkeleton class="h-12 w-24 rounded-xl" />
            <UiBaseSkeleton class="h-12 w-24 rounded-xl" />
            <UiBaseSkeleton class="h-12 w-24 rounded-xl" />
            <UiBaseSkeleton class="h-12 w-24 rounded-xl" />
          </div>
        </div>

        <div class="space-y-3.5">
          <UiBaseSkeleton class="h-5 w-48 rounded-lg" />
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <UiBaseSkeleton class="h-20 rounded-2xl" />
            <UiBaseSkeleton class="h-20 rounded-2xl" />
          </div>
        </div>

        <div class="space-y-3.5">
          <UiBaseSkeleton class="h-5 w-36 rounded-lg" />
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <UiBaseSkeleton class="h-16 rounded-xl" />
            <UiBaseSkeleton class="h-16 rounded-xl" />
            <UiBaseSkeleton class="h-16 rounded-xl" />
          </div>
        </div>

        <UiBaseSkeleton class="h-16 w-full rounded-2xl" />
        <UiBaseSkeleton class="h-32 w-full rounded-3xl" />
      </div>
    </div>
  </div>
</template>
