<script setup lang="ts">
import { Upload, Trash2, Loader2, Image as ImageIcon } from 'lucide-vue-next';

interface Props {
  imageUrl?: string | null;
  aspectClass?: string;
  recommendation?: string;
  isUploading?: boolean;
  error?: string | null;
  inputId?: string;
}

const props = withDefaults(defineProps<Props>(), {
  imageUrl: null,
  aspectClass: 'aspect-square',
  recommendation: 'پیشنهاد: تصویر مربعی (حداقل ۶۰۰×۶۰۰ پیکسل) با فرمت JPG/PNG/WebP',
  isUploading: false,
  error: null,
  inputId: undefined,
});

const emit = defineEmits<{
  selectFile: [file: File];
  remove: [];
}>();

const fileInputRef = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);
const localImgError = ref(false);

watch(
  () => props.imageUrl,
  () => {
    localImgError.value = false;
  },
);

function triggerBrowse() {
  if (props.isUploading) return;
  fileInputRef.value?.click();
}

function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) {
    emit('selectFile', file);
  }
  input.value = '';
}

function handleDrop(event: DragEvent) {
  event.preventDefault();
  isDragging.value = false;
  if (props.isUploading) return;
  const file = event.dataTransfer?.files?.[0];
  if (file) {
    emit('selectFile', file);
  }
}
</script>

<template>
  <div class="space-y-2 text-right" dir="rtl">
    <div
      :class="[
        'relative overflow-hidden rounded-2xl border-2 border-dashed transition-all bg-stone-950/60',
        props.aspectClass,
        isDragging
          ? 'border-gold-500 bg-gold-500/10'
          : 'border-stone-800 hover:border-stone-700',
      ]"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop="handleDrop"
    >
      <img
        v-if="props.imageUrl && !localImgError"
        :src="props.imageUrl"
        alt="پیش‌نمایش تصویر"
        class="w-full h-full object-cover"
        @error="localImgError = true"
      />

      <div
        v-else
        class="w-full h-full flex flex-col items-center justify-center p-4 text-center gap-2 text-stone-500"
      >
        <div
          class="w-11 h-11 rounded-2xl bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-400"
        >
          <ImageIcon class="w-5 h-5" :stroke-width="1.5" />
        </div>
        <span class="text-xs font-bold text-stone-300">
          تصویر را اینجا بکشید یا انتخاب کنید
        </span>
        <span class="text-[10px] text-stone-500">
          JPEG، PNG یا WebP (حداکثر ۵ مگابایت)
        </span>
      </div>

      <div
        v-if="props.isUploading"
        class="absolute inset-0 bg-stone-950/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-gold-400"
      >
        <Loader2 class="w-6 h-6 animate-spin" />
        <span class="text-xs font-bold">در حال بهینه‌سازی و بارگذاری...</span>
      </div>
    </div>

    <input
      :id="props.inputId"
      ref="fileInputRef"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      class="sr-only"
      @change="handleFileChange"
    />

    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <BaseButton
          type="button"
          size="sm"
          variant="outline"
          :disabled="props.isUploading"
          class="text-xs"
          @click="triggerBrowse"
        >
          <Upload class="w-3.5 h-3.5 ml-1" />
          {{ props.imageUrl ? 'تغییر تصویر' : 'انتخاب تصویر' }}
        </BaseButton>

        <BaseButton
          v-if="props.imageUrl"
          type="button"
          size="sm"
          variant="destructive"
          :disabled="props.isUploading"
          class="text-xs"
          @click="emit('remove')"
        >
          <Trash2 class="w-3.5 h-3.5 ml-1" />
          حذف
        </BaseButton>
      </div>

      <span class="text-[10px] text-stone-500 leading-relaxed">
        {{ props.recommendation }}
      </span>
    </div>

    <p v-if="props.error" class="text-[11px] font-bold text-red-400">
      {{ props.error }}
    </p>
  </div>
</template>
