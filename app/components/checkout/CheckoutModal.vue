<script setup lang="ts">
import { ArrowRight } from 'lucide-vue-next';

const { siteContent } = useSiteData();

const {
  checkoutModalOpen,
  step,
  isLoginMode,
  isLoggedInUser,
  firstName,
  lastName,
  phone,
  birthDate,
  availableGrinds,
  updateCustomBlendGrind,
  applyGrindToAllCustomBlends,
  destination,
  postalCode,
  paymentMethod,
  shippingAddress,
  otp,
  honeypot,
  fieldErrors,
  errorMessage,
  isCheckingPhone,
  isSubmitting,
  trackingCode,
  confirmedOrder,
  couponCode,
  appliedCoupon,
  couponError,
  isApplyingCoupon,
  summaryLines,
  roastInfo,
  basePrice,
  checkoutFinalPrice,
  directDiscountAmount,
  conditionalDiscountAmount,
  shippingResolution,
  payableFinalPrice,
  otpTimer,
  setDestination,
  handleApplyCoupon,
  handleRemoveCoupon,
  handleUserInfoSubmit,
  handleShippingSubmit,
  handleOtpSubmit,
  handleResendOtp,
  handleBackStep,
  toggleLoginMode,
  closeAndResetModal,
} = useCheckoutFlow();

const checkoutCopy = computed(() => siteContent.value.checkout);

const totalOrderWeight = computed(() =>
  (confirmedOrder.value?.items ?? []).reduce(
    (sum, it) => sum + (it.weightGrams ?? 0) * it.quantity,
    0,
  ),
);
const totalOrderCount = computed(() =>
  (confirmedOrder.value?.items ?? []).reduce((sum, it) => sum + it.quantity, 0),
);

const progressIndex = computed(() => {
  if (step.value === 'user_info') return 0;
  if (step.value === 'otp') return 1;
  return 2;
});

const progressSteps = computed(() => [
  { key: 'user_info', num: '۰۱', label: checkoutCopy.value.userInfoStepDesc },
  { key: 'otp', num: '۰۲', label: checkoutCopy.value.otpStepDesc },
  { key: 'shipping', num: '۰۳', label: checkoutCopy.value.shippingStepDesc },
]);

function handleSelectGrind(lineKey: string, grind: EspressoGrindOptionDto) {
  updateCustomBlendGrind(
    lineKey,
    grind.title,
    !grind.id.startsWith('fb_') ? grind.id : undefined,
  );
  if (fieldErrors.value.grind) {
    const { grind: _removed, ...rest } = fieldErrors.value;
    fieldErrors.value = rest;
  }
}

function handleApplyGrindAll(grind: EspressoGrindOptionDto) {
  applyGrindToAllCustomBlends(
    grind.title,
    !grind.id.startsWith('fb_') ? grind.id : undefined,
  );
  if (fieldErrors.value.grind) {
    const { grind: _removed, ...rest } = fieldErrors.value;
    fieldErrors.value = rest;
  }
}

const modalWidthClass = computed(() =>
  step.value === 'shipping' ? 'sm:max-w-xl lg:max-w-4xl' : 'sm:max-w-lg md:max-w-xl',
);

async function handleViewProfile() {
  closeAndResetModal();
  await navigateTo('/profile');
}
</script>

<template>
  <BaseModal
    :open="checkoutModalOpen"
    :show-close-button="true"
    :max-width-class="modalWidthClass"
    content-class="p-0 max-h-[92dvh] sm:max-h-[90dvh] flex flex-col"
    @close="closeAndResetModal"
  >
    <div class="px-6 py-4 border-b border-hairline bg-surface-sunken/60 shrink-0 space-y-3.5">
      <div class="flex items-center justify-between gap-3 pl-9">
        <div class="flex items-center gap-2.5">
          <button
            v-if="
              step !== 'user_info' &&
              step !== 'success' &&
              !(isLoggedInUser && step === 'shipping')
            "
            type="button"
            aria-label="بازگشت به مرحله قبل"
            class="size-7 rounded-md text-ink-muted hover:text-ink hover:bg-surface-elevated inline-flex items-center justify-center transition-colors cursor-pointer"
            @click="handleBackStep"
          >
            <ArrowRight class="w-4 h-4" />
          </button>
          <h3 class="text-base font-bold text-ink">
            {{
              step === 'success'
                ? checkoutCopy.modalSuccessTitle
                : checkoutCopy.modalTitle
            }}
          </h3>
        </div>
      </div>

      <ol
        v-if="step !== 'success'"
        class="grid grid-cols-3 gap-3 text-[11px]"
      >
        <li
          v-for="(item, idx) in progressSteps"
          :key="item.key"
          class="space-y-1.5"
        >
          <div
            :class="[
              'h-[2px] w-full transition-colors',
              idx <= progressIndex ? 'bg-brass' : 'bg-hairline-strong',
            ]"
          />
          <div class="flex items-center gap-1.5 truncate">
            <span
              :class="[
                'tabular-nums font-bold',
                idx <= progressIndex ? 'text-brass' : 'text-ink-muted/60',
              ]"
            >
              {{ item.num }}
            </span>
            <span
              :class="[
                'truncate',
                idx === progressIndex
                  ? 'text-ink font-semibold'
                  : idx < progressIndex
                    ? 'text-ink-soft'
                    : 'text-ink-muted/60',
              ]"
            >
              {{ item.label }}
            </span>
          </div>
        </li>
      </ol>
    </div>

    <div class="flex-1 overflow-y-auto p-5 sm:p-7 overflow-x-hidden">
      <Transition name="slide-rtl" mode="out-in">
        <UserInfoStep
          v-if="step === 'user_info'"
          key="user_info"
          v-model:first-name="firstName"
          v-model:last-name="lastName"
          v-model:phone="phone"
          v-model:birth-date="birthDate"
          v-model:honeypot="honeypot"
          :final-price="checkoutFinalPrice"
          :is-login-mode="isLoginMode"
          :is-checking-phone="isCheckingPhone"
          :field-errors="fieldErrors"
          :checkout-copy="checkoutCopy"
          :summary-lines="summaryLines"
          :roast-info="roastInfo"
          @toggle-login-mode="toggleLoginMode"
          @close="closeAndResetModal"
          @submit="handleUserInfoSubmit"
        />

        <OtpStep
          v-else-if="step === 'otp'"
          key="otp"
          v-model:otp="otp"
          :phone="phone"
          :timer="otpTimer"
          :is-submitting="isSubmitting"
          :final-price="payableFinalPrice"
          :field-errors="fieldErrors"
          :checkout-copy="checkoutCopy"
          :summary-lines="summaryLines"
          :roast-info="roastInfo"
          @resend="handleResendOtp"
          @back="handleBackStep"
          @submit="handleOtpSubmit"
        />

        <ShippingStep
          v-else-if="step === 'shipping'"
          key="shipping"
          v-model:postal-code="postalCode"
          v-model:payment-method="paymentMethod"
          v-model:shipping-address="shippingAddress"
          v-model:coupon-code="couponCode"
          :destination="destination"
          :base-price="basePrice"
          :direct-discount-amount="directDiscountAmount"
          :conditional-discount-amount="conditionalDiscountAmount"
          :payable-final-price="payableFinalPrice"
          :shipping-label="shippingResolution.shippingLabel"
          :is-free-shipping="shippingResolution.isFreeShipping"
          :remaining-for-free-shipping="shippingResolution.remainingForFreeShipping"
          :free-shipping-target="shippingResolution.freeShippingTarget"
          :is-logged-in="isLoggedInUser"
          :is-submitting="isSubmitting"
          :applied-coupon="appliedCoupon"
          :coupon-error="couponError"
          :is-applying-coupon="isApplyingCoupon"
          :field-errors="fieldErrors"
          :checkout-copy="checkoutCopy"
          :summary-lines="summaryLines"
          :available-grinds="availableGrinds"
          :roast-info="roastInfo"
          @update:destination="setDestination"
          @select-grind="handleSelectGrind"
          @apply-grind-all="handleApplyGrindAll"
          @apply-coupon="handleApplyCoupon"
          @remove-coupon="handleRemoveCoupon"
          @back="handleBackStep"
          @submit="handleShippingSubmit"
        />

        <SuccessStep
          v-else-if="step === 'success'"
          key="success"
          :first-name="firstName"
          :last-name="lastName"
          :phone="phone"
          :items="confirmedOrder?.items ?? []"
          :selected-weight="totalOrderWeight"
          :quantity="totalOrderCount"
          :final-price="confirmedOrder?.finalPrice ?? payableFinalPrice"
          :tracking-code="confirmedOrder?.id ?? trackingCode"
          :payment-method="confirmedOrder?.paymentMethod ?? paymentMethod"
          :payment-status="confirmedOrder?.paymentStatus ?? 'unpaid'"
          :destination="confirmedOrder?.destination ?? destination"
          :shipping-label="confirmedOrder?.shippingLabel ?? shippingResolution.shippingLabel"
          :checkout-copy="checkoutCopy"
          :roast-info="roastInfo"
          @close="closeAndResetModal"
          @view-profile="handleViewProfile"
        />
      </Transition>

      <div
        v-if="errorMessage"
        class="text-xs text-destructive bg-destructive/10 border border-destructive/25 p-3 rounded-lg mt-5 font-medium"
      >
        {{ errorMessage }}
      </div>
    </div>
  </BaseModal>
</template>
