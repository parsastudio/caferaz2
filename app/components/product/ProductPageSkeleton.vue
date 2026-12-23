<template>
  <div class="w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-14" dir="rtl">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
      <div class="lg:col-span-5 space-y-4">
        <BaseSkeleton class="aspect-square w-full rounded-xl" />
        <BaseSkeleton class="h-14 w-full" />
      </div>

      <div class="lg:col-span-7 space-y-7">
        <div class="space-y-3">
          <BaseSkeleton class="h-4 w-36" />
          <BaseSkeleton class="h-10 w-3/4" />
          <BaseSkeleton class="h-4 w-full" />
          <BaseSkeleton class="h-4 w-5/6" />
        </div>

        <div class="pt-7 border-t border-hairline space-y-4">
          <BaseSkeleton class="h-4 w-40" />
          <div class="flex flex-wrap gap-2">
            <BaseSkeleton class="h-10 w-24" />
            <BaseSkeleton class="h-10 w-24" />
            <BaseSkeleton class="h-10 w-24" />
            <BaseSkeleton class="h-10 w-24" />
          </div>
        </div>

        <div class="pt-7 border-t border-hairline space-y-4">
          <BaseSkeleton class="h-4 w-48" />
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <BaseSkeleton class="h-20" />
            <BaseSkeleton class="h-20" />
          </div>
          <BaseSkeleton class="h-16 w-full" />
        </div>

        <div class="pt-7 border-t border-hairline space-y-4">
          <BaseSkeleton class="h-4 w-36" />
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <BaseSkeleton class="h-16" />
            <BaseSkeleton class="h-16" />
            <BaseSkeleton class="h-16" />
          </div>
        </div>

        <div class="pt-6 border-t border-hairline space-y-4">
          <BaseSkeleton class="h-12 w-full" />
          <BaseSkeleton class="h-12 w-full" />
        </div>
      </div>
    </div>
  </div>
</template>
