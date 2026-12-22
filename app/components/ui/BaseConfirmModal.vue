<script setup lang="ts">
import { AlertTriangle, Loader2 } from 'lucide-vue-next';

interface Props {
  title?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
}

withDefaults(defineProps<Props>(), {
  title: 'تایید عملیات حذف',
  description: 'آیا از انجام این عملیات اطمینان دارید؟ این عمل غیرقابل بازگشت است.',
  confirmText: 'بله، حذف شود',
  cancelText: 'انصراف',
  isLoading: false,
});

const open = defineModel<boolean>('open', { required: true });

const emit = defineEmits<{
  (e: 'confirm'): void;
  (e: 'cancel'): void;
}>();

function handleCancel() {
  open.value = false;
  emit('cancel');
}
</script>

<template>
  <BaseModal
    :open="open"
    :prevent-close="isLoading"
    max-width-class="sm:max-w-md"
    content-class="p-6"
    @update:open="handleCancel"
  >
    <div class="space-y-4 text-right" dir="rtl">
      <div class="flex items-center gap-3">
        <div
          class="w-11 h-11 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center shrink-0"
        >
          <AlertTriangle class="w-5 h-5" />
        </div>
        <div>
          <h3 class="text-sm font-black text-stone-100">{{ title }}</h3>
          <p class="text-xs text-stone-400 mt-1 leading-relaxed">
            {{ description }}
          </p>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2 pt-3 border-t border-stone-800/80">
        <BaseButton
          type="button"
          variant="ghost"
          :disabled="isLoading"
          class="text-stone-400 hover:text-stone-200 text-xs"
          @click="handleCancel"
        >
          {{ cancelText }}
        </BaseButton>
        <BaseButton
          type="button"
          variant="destructive"
          :disabled="isLoading"
          class="bg-red-500 hover:bg-red-600 text-white font-black px-4 py-2 rounded-xl text-xs flex items-center gap-1.5"
          @click="emit('confirm')"
        >
          <Loader2 v-if="isLoading" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ confirmText }}</span>
        </BaseButton>
      </div>
    </div>
  </BaseModal>
</template>
