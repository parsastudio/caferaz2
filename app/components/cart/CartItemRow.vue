<script setup lang="ts">
import { Trash2, Plus, Minus, Image as ImageIcon } from 'lucide-vue-next';
import type { DetailedCartLine } from '~/composables/useCart';

interface Props {
  line: DetailedCartLine;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  increment: [key: string];
  decrement: [key: string];
  remove: [key: string];
}>();

const failedUrls = ref<Record<string, boolean>>({});
const hasValidImage = computed(
  () =>
    Boolean(props.line.imageUrl) && !failedUrls.value[props.line.imageUrl!],
);

function markFailed(url: string | null) {
  if (!url) return;
  failedUrls.value = { ...failedUrls.value, [url]: true };
}
</script>

<template>
  <article class="py-4 flex gap-3.5 text-right">
    <div class="size-16 rounded-lg overflow-hidden bg-surface-elevated shrink-0">
      <img
        v-if="hasValidImage"
        :src="props.line.imageUrl!"
        :alt="props.line.title"
        class="w-full h-full object-cover"
        @error="markFailed(props.line.imageUrl)"
      />
      <div
        v-else
        class="w-full h-full flex items-center justify-center border border-hairline rounded-lg bg-surface text-ink-muted/35"
        aria-hidden="true"
      >
        <ImageIcon class="w-4 h-4" :stroke-width="1.4" />
      </div>
    </div>

    <div class="flex-1 min-w-0 space-y-2">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0 space-y-1">
          <p class="text-[13px] font-bold text-ink leading-snug">
            {{ props.line.title }}
          </p>

          <div
            v-if="props.line.itemType === 'custom_blend'"
            class="text-[11px] text-ink-muted leading-5 space-y-0.5"
          >
            <p class="text-ink-soft font-medium">
              {{ props.line.unitLabel }} — {{ props.line.blend }}
            </p>
            <p :class="props.line.grind ? '' : 'text-brass'">
              {{
                props.line.grind ||
                'نوع آسیاب در مرحله نهایی کردن سفارش انتخاب می‌شود'
              }}
            </p>
          </div>

          <p v-else-if="props.line.unitLabel" class="text-[11px] text-ink-muted">
            {{ props.line.unitLabel }}
          </p>
        </div>

        <button
          type="button"
          aria-label="حذف از سبد"
          class="p-1 text-ink-muted/70 hover:text-destructive transition-colors cursor-pointer shrink-0"
          @click="emit('remove', props.line.key)"
        >
          <Trash2 class="w-3.5 h-3.5" :stroke-width="1.6" />
        </button>
      </div>

      <div class="flex items-center justify-between gap-3 pt-1">
        <div class="inline-flex items-center gap-0.5 bg-surface-sunken border border-hairline rounded-md p-0.5">
          <button
            type="button"
            aria-label="کاهش تعداد"
            class="size-6 rounded-sm hover:bg-surface-elevated text-ink-soft inline-flex items-center justify-center cursor-pointer transition-colors"
            @click="emit('decrement', props.line.key)"
          >
            <Minus class="w-3 h-3" />
          </button>
          <span class="min-w-6 text-center text-xs font-bold text-ink tabular-nums">
            {{ toPersianDigits(props.line.quantity) }}
          </span>
          <button
            type="button"
            aria-label="افزایش تعداد"
            :disabled="props.line.quantity >= props.line.maxQuantity"
            class="size-6 rounded-sm hover:bg-surface-elevated text-brass inline-flex items-center justify-center cursor-pointer transition-colors disabled:opacity-30"
            @click="emit('increment', props.line.key)"
          >
            <Plus class="w-3 h-3" />
          </button>
        </div>

        <span class="text-xs font-bold text-ink tabular-nums">
          {{ formatPersianNumber(props.line.lineBasePrice) }}
          <span class="text-[10px] text-ink-muted font-normal mr-0.5">تومان</span>
        </span>
      </div>
    </div>
  </article>
</template>
