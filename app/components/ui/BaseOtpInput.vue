<script setup lang="ts">
interface Props {
  length?: number;
  disabled?: boolean;
  hasError?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  length: 4,
  disabled: false,
  hasError: false,
});

const modelValue = defineModel<string>({ required: true });

const inputRefs = ref<(HTMLInputElement | null)[]>([]);

const digits = computed(() =>
  Array.from({ length: props.length }, (_, i) => modelValue.value[i] || ''),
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
  const clean = sanitizeNumericString(target.value);

  if (clean.length > 1) {
    const full = clean.slice(0, props.length);
    modelValue.value = full;
    const focusIdx = Math.min(full.length, props.length - 1);
    inputRefs.value[focusIdx]?.focus();
    return;
  }

  const nextDigits = [...digits.value];
  nextDigits[index] = clean;
  target.value = clean;

  modelValue.value = nextDigits.join('');

  if (clean && index < props.length - 1) {
    inputRefs.value[index + 1]?.focus();
  }
}

function handleKeyDown(event: KeyboardEvent, index: number) {
  if (event.key === 'ArrowLeft' && index > 0) {
    event.preventDefault();
    inputRefs.value[index - 1]?.focus();
    return;
  }
  if (event.key === 'ArrowRight' && index < props.length - 1) {
    event.preventDefault();
    inputRefs.value[index + 1]?.focus();
    return;
  }
  if (event.key === 'Backspace') {
    const nextDigits = [...digits.value];
    if (digits.value[index] === '') {
      if (index > 0) {
        nextDigits[index - 1] = '';
        modelValue.value = nextDigits.join('');
        inputRefs.value[index - 1]?.focus();
      }
    } else {
      nextDigits[index] = '';
      modelValue.value = nextDigits.join('');
    }
  }
}

function handlePaste(event: ClipboardEvent) {
  event.preventDefault();
  const raw = event.clipboardData?.getData('text') || '';
  const pasted = sanitizeNumericString(raw).slice(0, props.length);

  if (pasted.length > 0) {
    modelValue.value = pasted;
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
      :autocomplete="index === 0 ? 'one-time-code' : 'off'"
      :aria-label="`رقم ${index + 1} از ${length}`"
      :maxlength="index === 0 ? length : 1"
      :value="digit"
      :disabled="disabled"
      :class="[
        'w-12 h-14 text-center text-xl font-bold bg-surface-sunken border rounded-lg outline-none text-ink transition-colors tabular-nums',
        hasError
          ? 'border-destructive/70 focus:border-destructive focus:ring-2 focus:ring-destructive/20'
          : 'border-hairline-strong focus:border-brass focus:ring-2 focus:ring-brass/20',
      ]"
      @input="handleDigitInput($event, index)"
      @keydown="handleKeyDown($event, index)"
      @paste="handlePaste"
    />
  </div>
</template>
