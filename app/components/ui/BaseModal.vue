<script setup lang="ts">
import { X } from 'lucide-vue-next';

interface Props {
  showCloseButton?: boolean;
  preventClose?: boolean;
  maxWidthClass?: string;
  contentClass?: string;
}

const props = withDefaults(defineProps<Props>(), {
  showCloseButton: true,
  preventClose: false,
  maxWidthClass: 'sm:max-w-lg md:max-w-xl',
  contentClass: 'p-6 md:p-8',
});

const open = defineModel<boolean>('open', { required: true });

const emit = defineEmits<{
  (e: 'close'): void;
}>();

function handleClose() {
  if (props.preventClose) return;
  open.value = false;
  emit('close');
}

function handleKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) {
    handleClose();
  }
}

watch(
  open,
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
        v-if="open"
        class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
        dir="rtl"
      >
        <div
          class="fixed inset-0 bg-black/65 backdrop-blur-xs"
          @click="handleClose"
        />
        <div
          :class="
            cn(
              'relative z-10 w-full max-h-[92dvh] overflow-y-auto rounded-xl bg-surface border border-hairline-strong text-ink text-right shadow-2xl shadow-black/50',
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
            class="absolute top-3.5 left-3.5 z-20 size-8 flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors cursor-pointer"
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
