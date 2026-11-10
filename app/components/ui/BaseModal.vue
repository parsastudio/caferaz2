<script setup lang="ts">
import { X } from 'lucide-vue-next';
import { cn } from '~/core/normalizers';

interface Props {
  open: boolean;
  showCloseButton?: boolean;
  maxWidthClass?: string;
  contentClass?: string;
}

const props = withDefaults(defineProps<Props>(), {
  showCloseButton: true,
  maxWidthClass: 'sm:max-w-lg md:max-w-xl',
  contentClass: 'p-6 md:p-8',
});

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'close'): void;
}>();

function handleClose() {
  emit('update:open', false);
  emit('close');
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
        dir="rtl"
      >
        <div
          class="fixed inset-0 bg-black/70 backdrop-blur-xs"
          @click="handleClose"
        />
        <div
          :class="
            cn(
              'relative z-10 w-full rounded-2xl bg-stone-900 border border-stone-800/90 text-stone-100 text-right shadow-2xl shadow-black/90 ring-1 ring-white/5 overflow-hidden',
              props.maxWidthClass,
              props.contentClass,
            )
          "
          role="dialog"
          aria-modal="true"
        >
          <button
            v-if="showCloseButton"
            type="button"
            class="absolute top-3 left-3 z-20 p-1.5 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-stone-800/60 transition-colors cursor-pointer"
            aria-label="بستن"
            @click="handleClose"
          >
            <X class="w-4 h-4" />
          </button>
          <slot />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
