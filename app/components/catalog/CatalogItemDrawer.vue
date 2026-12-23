<script setup lang="ts">
import { X } from 'lucide-vue-next';

interface Props {
  item: CatalogItemDto | null;
  sectionTitle: string;
  quantityInCart: number;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  close: [];
  add: [item: CatalogItemDto];
  increment: [item: CatalogItemDto];
  decrement: [item: CatalogItemDto];
}>();

const failedUrls = ref<Record<string, boolean>>({});
const hasValidImage = computed(
  () =>
    Boolean(props.item?.imageUrl) &&
    !failedUrls.value[props.item!.imageUrl!],
);

function markFailed(url: string | null | undefined) {
  if (!url) return;
  failedUrls.value = { ...failedUrls.value, [url]: true };
}

function handleKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.item) {
    emit('close');
  }
}

watch(
  () => Boolean(props.item),
  (isOpen) => {
    if (!import.meta.client) return;
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    }
  },
  { immediate: true },
);

onUnmounted(() => {
  if (!import.meta.client) return;
  document.body.style.overflow = '';
  window.removeEventListener('keydown', handleKeyDown);
});
</script>

<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="props.item"
        class="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end"
        dir="rtl"
      >
        <div
          class="fixed inset-0 bg-black/65 backdrop-blur-xs"
          @click="emit('close')"
        />

        <aside
          role="dialog"
          aria-modal="true"
          :aria-label="props.item.title"
          class="relative z-10 w-full sm:max-w-md max-h-[90dvh] sm:max-h-screen sm:h-full bg-surface border-t sm:border-t-0 sm:border-r border-hairline-strong rounded-t-2xl sm:rounded-none shadow-2xl shadow-black/50 flex flex-col"
        >
          <div class="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
            <span class="w-10 h-1 rounded-full bg-hairline-strong" />
          </div>

          <div class="px-6 py-4 border-b border-hairline flex items-center justify-between gap-3 shrink-0">
            <span class="text-xs font-semibold text-ink-muted truncate">
              {{ props.sectionTitle }}
            </span>
            <button
              type="button"
              aria-label="بستن جزئیات محصول"
              class="size-8 rounded-md text-ink-muted hover:text-ink hover:bg-surface-elevated inline-flex items-center justify-center transition-colors cursor-pointer"
              @click="emit('close')"
            >
              <X class="w-4 h-4" />
            </button>
          </div>

          <div class="flex-1 overflow-y-auto p-6 space-y-6 text-right">
            <div class="overflow-hidden rounded-xl bg-surface-elevated aspect-square">
              <img
                v-if="hasValidImage"
                :src="props.item.imageUrl!"
                :alt="props.item.title"
                class="w-full h-full object-cover"
                @error="markFailed(props.item.imageUrl)"
              />
              <div
                v-else
                class="w-full h-full p-7 flex flex-col justify-between border border-hairline rounded-xl"
              >
                <span class="text-[11px] font-semibold text-brass">
                  {{ props.sectionTitle }}
                </span>
                <p class="text-2xl font-black text-ink leading-snug">
                  {{ props.item.title }}
                </p>
                <span class="text-xs text-ink-muted font-medium">
                  {{ props.item.unitLabel }}
                </span>
              </div>
            </div>

            <div class="space-y-3">
              <div class="flex flex-wrap items-center gap-2 text-xs">
                <span class="text-ink-muted font-medium">
                  {{ props.item.unitLabel }}
                </span>
                <template v-if="props.item.badgeText">
                  <span class="w-1 h-1 rounded-full bg-hairline-strong" aria-hidden="true" />
                  <span class="text-brass font-semibold">
                    {{ props.item.badgeText }}
                  </span>
                </template>
              </div>

              <h2 class="text-2xl font-black text-ink leading-snug">
                {{ props.item.title }}
              </h2>

              <p
                v-if="props.item.subtitle"
                class="text-sm font-medium text-ink-soft leading-relaxed"
              >
                {{ props.item.subtitle }}
              </p>

              <p
                v-if="props.item.description"
                class="text-xs sm:text-sm text-ink-muted leading-7 pt-3 border-t border-hairline"
              >
                {{ props.item.description }}
              </p>
            </div>

            <dl class="pt-4 border-t border-hairline space-y-2.5 text-xs">
              <div class="flex items-center justify-between">
                <dt class="text-ink-muted">بسته‌بندی</dt>
                <dd class="font-semibold text-ink">{{ props.item.unitLabel }}</dd>
              </div>
              <div class="flex items-center justify-between">
                <dt class="text-ink-muted">وضعیت موجودی</dt>
                <dd
                  :class="[
                    'font-semibold inline-flex items-center gap-1.5',
                    isCatalogItemOutOfStock(props.item)
                      ? 'text-destructive'
                      : 'text-emerald-400',
                  ]"
                >
                  <span
                    :class="[
                      'size-1.5 rounded-full',
                      isCatalogItemOutOfStock(props.item)
                        ? 'bg-destructive'
                        : 'bg-emerald-400',
                    ]"
                  />
                  <span>{{ getCatalogItemStockLabel(props.item) }}</span>
                </dd>
              </div>
            </dl>
          </div>

          <div class="p-6 border-t border-hairline bg-surface-sunken/70 space-y-3 shrink-0">
            <div class="flex items-baseline justify-between">
              <span class="text-xs text-ink-muted font-medium">قیمت واحد</span>
              <div class="text-xl font-black text-ink tabular-nums">
                {{ formatPersianNumber(props.item.price) }}
                <span class="text-xs font-medium text-ink-muted mr-1">تومان</span>
              </div>
            </div>

            <CatalogQuantityControl
              :item="props.item"
              :quantity-in-cart="props.quantityInCart"
              full-width
              @add="emit('add', $event)"
              @increment="emit('increment', $event)"
              @decrement="emit('decrement', $event)"
            />
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>
