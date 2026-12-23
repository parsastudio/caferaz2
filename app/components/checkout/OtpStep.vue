<script setup lang="ts">
import { Smartphone, Loader2 } from 'lucide-vue-next';
import type { DetailedCartLine } from '~/composables/useCart';

interface Props {
  phone: string;
  timer: number;
  isSubmitting: boolean;
  finalPrice: number;
  fieldErrors: Record<string, string>;
  checkoutCopy: SiteCheckoutContent;
  summaryLines: DetailedCartLine[];
  roastInfo?: RoastInfo | null;
}

const props = defineProps<Props>();

const otp = defineModel<string>('otp', { required: true });

const emit = defineEmits<{
  resend: [];
  back: [];
  submit: [];
}>();

const otpInputRef = ref<{ focusFirst: () => void } | null>(null);

watch(
  () => props.isSubmitting,
  (busy, wasBusy) => {
    if (wasBusy && !busy && props.timer > 0) {
      nextTick(() => {
        otpInputRef.value?.focusFirst();
      });
    }
  },
);

function handleResendClick() {
  emit('resend');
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
      :lines="summaryLines"
      :roast-info="roastInfo"
      :checkout-copy="checkoutCopy"
    />

    <div class="text-center space-y-2 pt-2">
      <Smartphone class="w-6 h-6 text-brass mx-auto" :stroke-width="1.5" />
      <p class="text-sm font-bold text-ink">
        {{ checkoutCopy.otpModalHeading }}
      </p>
      <p class="text-xs text-ink-muted leading-relaxed max-w-xs mx-auto">
        {{ checkoutCopy.otpNoticePrefix }}
        <span class="text-brass font-bold tracking-wider tabular-nums" dir="ltr">
          {{ toPersianDigits(phone) }}
        </span>
      </p>
    </div>

    <BaseOtpInput
      ref="otpInputRef"
      v-model="otp"
      :disabled="isSubmitting"
      :has-error="Boolean(fieldErrors.otp)"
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

    <div class="border-t border-hairline pt-4 mt-4 flex items-center justify-between gap-3">
      <div class="text-right">
        <span class="text-[11px] text-ink-muted block">
          {{ checkoutCopy.payableAmountPrefix }}
        </span>
        <span class="text-base font-black text-ink tabular-nums">
          {{ formatPersianNumber(finalPrice) }}
          <span class="text-[11px] font-normal text-ink-muted">تومان</span>
        </span>
      </div>
      <div class="flex gap-2">
        <BaseButton
          type="button"
          variant="ghost"
          size="sm"
          :disabled="isSubmitting"
          @click="emit('back')"
        >
          {{ checkoutCopy.editDetailsButton }}
        </BaseButton>
        <BaseButton
          type="submit"
          size="default"
          :disabled="isSubmitting"
          class="px-5 text-xs font-bold"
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
