<script setup lang="ts">
import { LayoutGrid, List, ArrowUpDown, Check } from 'lucide-vue-next';

interface Props {
  badges: string[];
  totalCount: number;
  filteredCount: number;
  showViewToggle?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  showViewToggle: true,
});

const selectedBadge = defineModel<string | null>('selectedBadge', {
  required: true,
});
const inStockOnly = defineModel<boolean>('inStockOnly', { required: true });
const sortBy = defineModel<CatalogSortOption>('sortBy', { required: true });
const viewMode = defineModel<CatalogViewMode>('viewMode', { required: true });

const hasActiveFilter = computed(
  () => selectedBadge.value !== null || inStockOnly.value,
);
</script>

<template>
  <div
    :class="[
      'border-b border-hairline flex flex-col md:flex-row md:items-center gap-x-6 gap-y-2',
      props.badges.length > 0 ? 'md:justify-between' : 'md:justify-end',
    ]"
    dir="rtl"
  >
    <div
      v-if="props.badges.length > 0"
      class="flex items-center gap-5 overflow-x-auto overflow-y-hidden whitespace-nowrap no-scrollbar"
    >
      <button
        type="button"
        :class="[
          'relative py-3.5 text-xs transition-colors cursor-pointer shrink-0',
          selectedBadge === null
            ? 'text-ink font-bold'
            : 'text-ink-muted hover:text-ink-soft font-medium',
        ]"
        @click="selectedBadge = null"
      >
        <span>همه محصولات</span>
        <span class="mr-1 text-[10px] text-ink-muted tabular-nums">
          ({{ toPersianDigits(props.totalCount) }})
        </span>
        <span
          v-if="selectedBadge === null"
          class="absolute inset-x-0 bottom-0 h-[2px] bg-brass"
        />
      </button>

      <button
        v-for="badge in props.badges"
        :key="badge"
        type="button"
        :class="[
          'relative py-3.5 text-xs transition-colors cursor-pointer shrink-0',
          selectedBadge === badge
            ? 'text-ink font-bold'
            : 'text-ink-muted hover:text-ink-soft font-medium',
        ]"
        @click="selectedBadge = selectedBadge === badge ? null : badge"
      >
        <span>{{ badge }}</span>
        <span
          v-if="selectedBadge === badge"
          class="absolute inset-x-0 bottom-0 h-[2px] bg-brass"
        />
      </button>
    </div>

    <div class="py-2.5 md:py-3 flex flex-wrap items-center justify-between md:justify-end gap-4 text-xs shrink-0">
      <label class="inline-flex items-center gap-2 cursor-pointer select-none text-ink-soft">
        <input
          v-model="inStockOnly"
          type="checkbox"
          class="sr-only"
        />
        <span
          :class="[
            'size-4 shrink-0 rounded-sm border inline-flex items-center justify-center transition-colors',
            inStockOnly
              ? 'bg-brass border-brass text-primary-foreground'
              : 'bg-surface-sunken border-hairline-strong text-transparent',
          ]"
          aria-hidden="true"
        >
          <Check class="w-3 h-3" :stroke-width="2.5" />
        </span>
        <span class="text-xs font-medium">فقط موجودها</span>
      </label>

      <span class="hidden sm:block h-4 w-px bg-hairline" aria-hidden="true" />

      <div class="inline-flex items-center gap-1.5 text-ink-muted">
        <ArrowUpDown class="w-3.5 h-3.5 shrink-0" :stroke-width="1.6" />
        <select
          v-model="sortBy"
          aria-label="مرتب‌سازی محصولات"
          class="bg-transparent text-xs font-medium text-ink-soft hover:text-ink outline-none cursor-pointer py-1"
        >
          <option value="recommended" class="bg-surface text-ink">پیشنهادی</option>
          <option value="price_asc" class="bg-surface text-ink">ارزان‌ترین</option>
          <option value="price_desc" class="bg-surface text-ink">گران‌ترین</option>
        </select>
      </div>

      <template v-if="props.showViewToggle">
        <span class="hidden sm:block h-4 w-px bg-hairline" aria-hidden="true" />
        <div
          class="inline-flex items-center gap-1"
          role="group"
          aria-label="حالت نمایش"
        >
          <button
            type="button"
            aria-label="نمایش گالری"
            :aria-pressed="viewMode === 'gallery'"
            :class="[
              'size-7 rounded-md inline-flex items-center justify-center transition-colors cursor-pointer',
              viewMode === 'gallery'
                ? 'bg-surface-elevated text-brass'
                : 'text-ink-muted hover:text-ink',
            ]"
            @click="viewMode = 'gallery'"
          >
            <LayoutGrid class="w-3.5 h-3.5" :stroke-width="1.75" />
          </button>
          <button
            type="button"
            aria-label="نمایش فهرست سریع"
            :aria-pressed="viewMode === 'ledger'"
            :class="[
              'size-7 rounded-md inline-flex items-center justify-center transition-colors cursor-pointer',
              viewMode === 'ledger'
                ? 'bg-surface-elevated text-brass'
                : 'text-ink-muted hover:text-ink',
            ]"
            @click="viewMode = 'ledger'"
          >
            <List class="w-3.5 h-3.5" :stroke-width="1.75" />
          </button>
        </div>
      </template>

      <span
        v-if="hasActiveFilter"
        class="text-[11px] text-ink-muted tabular-nums"
      >
        {{ toPersianDigits(props.filteredCount) }} نتیجه
      </span>
    </div>
  </div>
</template>
