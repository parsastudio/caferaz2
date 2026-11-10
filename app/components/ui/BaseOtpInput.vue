<script setup lang="ts">
import { toEnglishDigits } from '~/core/normalizers';

interface Props {
  modelValue: string;
  length?: number;
  disabled?: boolean;
  hasError?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  length: 4,
  disabled: false,
  hasError: false,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const inputRefs = ref<(HTMLInputElement | null)[]>([]);

const digits = computed(() =>
  Array.from({ length: props.length }, (_, i) => props.modelValue[i] || ''),
);

function setInputRef(el: Element | ComponentPublicInstance | null, index: number) {
  inputRefs.value[index] = el instanceof HTMLInputElement ? el : null;
}

function focusFirst() {
  inputRefs.value[0]?.focus();
}

defineExpose({
  focusFirst,
});

function handleDigitInput(event: Event, index: number) {
  const target = event.target as HTMLInputElement;
  const clean = toEnglishDigits(target.value).replace(/[^0-9]/g, '');
  const nextDigits = [...digits.value];
  nextDigits[index] = clean ? clean.slice(-1) : '';

  const fullValue = nextDigits.join('');
  emit('update:modelValue', fullValue);

  if (clean && index < props.length - 1) {
    inputRefs.value[index + 1]?.focus();
  }
}

function handleKeyDown(event: KeyboardEvent, index: number) {
  if (event.key === 'Backspace') {
    const nextDigits = [...digits.value];
    if (digits.value[index] === '') {
      if (index > 0) {
        nextDigits[index - 1] = '';
        emit('update:modelValue', nextDigits.join(''));
        inputRefs.value[index - 1]?.focus();
      }
    } else {
      nextDigits[index] = '';
      emit('update:modelValue', nextDigits.join(''));
    }
  }
}

function handlePaste(event: ClipboardEvent) {
  event.preventDefault();
  const raw = event.clipboardData?.getData('text') || '';
  const pasted = toEnglishDigits(raw)
    .replace(/[^0-9]/g, '')
    .slice(0, props.length);

  if (pasted.length > 0) {
    emit('update:modelValue', pasted);
    const focusIdx = Math.min(pasted.length, props.length - 1);
    inputRefs.value[focusIdx]?.focus();
  }
}
</script>

<template>
  <div class="flex justify-center gap-3 py-2 font-sans" dir="ltr">
    <input
      v-for="(digit, index) in digits"
      :key="index"
      :ref="(el) => setInputRef(el, index)"
      type="text"
      inputmode="numeric"
      pattern="[0-9]*"
      maxlength="1"
      :value="digit"
      :disabled="disabled"
      :class="[
        'w-12 h-14 text-center text-xl font-black bg-stone-950 border-2 rounded-xl outline-none text-gold-400 transition-all shadow-inner',
        hasError
          ? 'border-destructive/60 focus:border-destructive focus:ring-destructive/30'
          : 'border-stone-800/80 focus:border-gold-500 focus:ring-gold-500',
      ]"
      @input="handleDigitInput($event, index)"
      @keydown="handleKeyDown($event, index)"
      @paste="handlePaste"
    />
  </div>
</template>
