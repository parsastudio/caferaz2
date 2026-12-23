<script setup lang="ts">
import { X, ArrowLeft } from 'lucide-vue-next';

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
  openCart: [];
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
        class="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center sm:p-6"
        dir="rtl"
      >
        <div
          class="fixed inset-0 bg-black/65 backdrop-blur-xs"
          @click="emit('close')"
        />

        <div
          role="dialog"
          aria-modal="true"
          :aria-label="props.item.title"
          :class="[
            'relative z-10 w-full max-h-[88dvh] sm:max-h-[84dvh] bg-surface border border-hairline-strong rounded-t-2xl sm:rounded-xl shadow-2xl shadow-black/50 flex flex-col overflow-hidden',
            hasValidImage ? 'sm:max-w-3xl' : 'sm:max-w-lg',
          ]"
        >
          <div class="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
            <span class="w-10 h-1 rounded-full bg-hairline-strong" />
          </div>

          <button
            type="button"
            aria-label="بستن جزئیات محصول"
            class="absolute top-3.5 left-3.5 z-20 size-8 rounded-md bg-canvas/75 sm:bg-transparent backdrop-blur-xs sm:backdrop-blur-none text-ink-muted hover:text-ink hover:bg-surface-elevated inline-flex items-center justify-center transition-colors cursor-pointer"
            @click="emit('close')"
          >
            <X class="w-4 h-4" />
          </button>

          <div
            :class="[
              'flex-1 min-h-0 flex flex-col overflow-hidden',
              hasValidImage ? 'sm:grid sm:grid-cols-12' : '',
            ]"
          >
            <div
              v-if="hasValidImage"
              class="sm:col-span-5 shrink-0 bg-surface-elevated aspect-[16/10] sm:aspect-auto sm:h-full overflow-hidden"
            >
              <img
                :src="props.item.imageUrl!"
                :alt="props.item.title"
                class="w-full h-full object-cover"
                @error="markFailed(props.item.imageUrl)"
              />
            </div>

            <div
              :class="[
                'flex-1 min-h-0 flex flex-col overflow-hidden',
                hasValidImage ? 'sm:col-span-7' : '',
              ]"
            >
              <div class="flex-1 overflow-y-auto p-6 space-y-5 text-right">
                <div class="space-y-2.5 pl-9">
                  <div class="flex flex-wrap items-center gap-2 text-xs">
                    <span class="text-ink-muted font-medium">
                      {{ props.sectionTitle }}
                    </span>
                    <span class="w-1 h-1 rounded-full bg-hairline-strong" aria-hidden="true" />
                    <span class="text-ink-soft font-medium">
                      {{ props.item.unitLabel }}
                    </span>
                    <template v-if="props.item.badgeText">
                      <span class="w-1 h-1 rounded-full bg-hairline-strong" aria-hidden="true" />
                      <span class="text-brass font-semibold">
                        {{ props.item.badgeText }}
                      </span>
                    </template>
                  </div>

                  <h2 class="text-xl sm:text-2xl font-black text-ink leading-snug">
                    {{ props.item.title }}
                  </h2>

                  <p
                    v-if="props.item.subtitle"
                    class="text-sm font-medium text-ink-soft leading-relaxed"
                  >
                    {{ props.item.subtitle }}
                  </p>
                </div>

                <p
                  v-if="props.item.description"
                  class="text-xs sm:text-sm text-ink-muted leading-7 pt-4 border-t border-hairline"
                >
                  {{ props.item.description }}
                </p>

                <dl class="pt-4 border-t border-hairline flex flex-wrap items-center gap-x-8 gap-y-3 text-xs">
                  <div>
                    <dt class="text-[11px] text-ink-muted">بسته‌بندی</dt>
                    <dd class="font-semibold text-ink mt-0.5">{{ props.item.unitLabel }}</dd>
                  </div>
                  <div>
                    <dt class="text-[11px] text-ink-muted">وضعیت موجودی</dt>
                    <dd
                      :class="[
                        'font-semibold inline-flex items-center gap-1.5 mt-0.5',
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

              <div class="px-6 py-4 border-t border-hairline bg-surface-sunken/70 space-y-3 shrink-0">
                <div class="flex items-baseline justify-between gap-3">
                  <span class="text-xs text-ink-muted font-medium">قیمت واحد</span>
                  <div class="text-lg sm:text-xl font-black text-ink tabular-nums">
                    {{ formatPersianNumber(props.item.price) }}
                    <span class="text-xs font-medium text-ink-muted mr-1">تومان</span>
                  </div>
                </div>

                <div
                  v-if="props.quantityInCart > 0"
                  class="flex items-center gap-2.5"
                >
                  <CatalogQuantityControl
                    :item="props.item"
                    :quantity-in-cart="props.quantityInCart"
                    @add="emit('add', $event)"
                    @increment="emit('increment', $event)"
                    @decrement="emit('decrement', $event)"
                  />
                  <BaseButton
                    class="flex-1 h-9 text-xs font-bold"
                    @click="emit('openCart')"
                  >
                    <span>مشاهده سبد خرید</span>
                    <ArrowLeft class="w-3.5 h-3.5 mr-1" />
                  </BaseButton>
                </div>

                <CatalogQuantityControl
                  v-else
                  :item="props.item"
                  :quantity-in-cart="props.quantityInCart"
                  full-width
                  @add="emit('add', $event)"
                  @increment="emit('increment', $event)"
                  @decrement="emit('decrement', $event)"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
