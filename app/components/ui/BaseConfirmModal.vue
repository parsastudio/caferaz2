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
  confirm: [];
  cancel: [];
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
      <div class="flex items-start gap-3">
        <div
          class="size-10 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive flex items-center justify-center shrink-0"
        >
          <AlertTriangle class="w-4 h-4" />
        </div>
        <div class="min-w-0">
          <h3 class="text-sm font-bold text-ink">{{ title }}</h3>
          <p class="text-xs text-ink-muted mt-1 leading-relaxed">
            {{ description }}
          </p>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2 pt-4 border-t border-hairline">
        <BaseButton
          type="button"
          variant="ghost"
          size="sm"
          :disabled="isLoading"
          @click="handleCancel"
        >
          {{ cancelText }}
        </BaseButton>
        <BaseButton
          type="button"
          variant="destructive"
          size="sm"
          :disabled="isLoading"
          class="bg-destructive hover:bg-destructive/90 text-destructive-foreground border-transparent px-4"
          @click="emit('confirm')"
        >
          <Loader2 v-if="isLoading" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ confirmText }}</span>
        </BaseButton>
      </div>
    </div>
  </BaseModal>
</template>
