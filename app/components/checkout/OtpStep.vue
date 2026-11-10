<script setup lang="ts">
import { Smartphone, Loader2 } from 'lucide-vue-next';
import { formatPersianNumber, toPersianDigits } from '~/core/normalizers';
import type { SiteCheckoutContent } from '~/domain/content.schema';
import type { RoastInfo } from '~/domain/shared.schema';

interface Props {
  phone: string;
  otp: string;
  timer: number;
  isSubmitting: boolean;
  finalPrice: number;
  fieldErrors: Record<string, string>;
  checkoutCopy: SiteCheckoutContent;
  summaryData: {
    blend: string;
    grind: string;
    weightGrams: number;
    quantity: number;
    roastInfo?: RoastInfo | null;
  };
}

defineProps<Props>();

const emit = defineEmits<{
  (e: 'update:otp', val: string): void;
  (e: 'resend'): void;
  (e: 'back'): void;
  (e: 'submit'): void;
}>();

const otpInputRef = ref<{ focusFirst: () => void } | null>(null);

function handleResendClick() {
  emit('resend');
  nextTick(() => {
    otpInputRef.value?.focusFirst();
  });
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}
</script>

<template>
  <form
    class="space-y-4 text-right"
    dir="rtl"
    @submit.prevent="emit('submit')"
  >
    <OrderSummaryCard
      :blend="summaryData.blend"
      :grind="summaryData.grind"
      :weight-grams="summaryData.weightGrams"
      :quantity="summaryData.quantity"
      :roast-info="summaryData.roastInfo"
      :checkout-copy="checkoutCopy"
    />

    <div class="text-center space-y-1.5 pt-1">
      <div
        class="w-10 h-10 rounded-full bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center mx-auto mb-1"
      >
        <Smartphone class="w-5 h-5" />
      </div>
      <p class="text-xs font-black text-stone-200">
        {{ checkoutCopy.otpModalHeading }}
      </p>
      <p class="text-[11px] text-stone-400 leading-relaxed max-w-xs mx-auto">
        {{ checkoutCopy.otpNoticePrefix }}
        <span
          class="text-gold-400 font-bold tracking-wider font-sans"
          dir="ltr"
        >
          {{ toPersianDigits(phone) }}
        </span>
      </p>
    </div>

    <BaseOtpInput
      ref="otpInputRef"
      :model-value="otp"
      :disabled="isSubmitting"
      :has-error="Boolean(fieldErrors.otp)"
      @update:model-value="emit('update:otp', $event)"
    />

    <p
      v-if="fieldErrors.otp"
      class="text-[10px] text-destructive font-bold text-center mt-1"
    >
      {{ fieldErrors.otp }}
    </p>

    <div class="text-center">
      <span v-if="timer > 0" class="text-xs text-stone-500 font-medium">
        {{ checkoutCopy.resendCountdownPrefix }}
        <span class="text-stone-300 font-bold font-sans">
          {{ toPersianDigits(formatTime(timer)) }}
        </span>
      </span>
      <button
        v-else
        type="button"
        :disabled="isSubmitting"
        class="text-xs text-gold-500 hover:text-gold-400 font-bold hover:underline cursor-pointer"
        @click="handleResendClick"
      >
        {{ checkoutCopy.resendButtonText }}
      </button>
    </div>

    <div
      class="border-t border-stone-850 pt-4 mt-4 flex items-center justify-between"
    >
      <div class="text-right">
        <span class="text-[10px] text-stone-500 block font-bold">
          {{ checkoutCopy.payableAmountPrefix }}
        </span>
        <span class="text-sm font-black text-gold-500 font-sans">
          {{ formatPersianNumber(finalPrice) }} تومان
        </span>
      </div>
      <div class="flex gap-2">
        <BaseButton
          type="button"
          variant="ghost"
          :disabled="isSubmitting"
          class="text-stone-400 hover:text-stone-200 text-xs"
          @click="emit('back')"
        >
          {{ checkoutCopy.editDetailsButton }}
        </BaseButton>
        <BaseButton
          type="submit"
          :disabled="isSubmitting"
          class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-bold px-5 py-2.5 rounded-xl flex items-center gap-1.5 text-xs"
        >
          <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin" />
          <span>
            {{
              isSubmitting
                ? checkoutCopy.verifyingButton
                : checkoutCopy.verifyAndSubmitButton
            }}
          </span>
        </BaseButton>
      </div>
    </div>
  </form>
</template>
