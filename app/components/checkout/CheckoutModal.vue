<script setup lang="ts">
import { ShoppingBag, ArrowLeft } from 'lucide-vue-next';

const { siteContent } = useSiteData();

const {
  checkoutModalOpen,
  checkoutSession,
  step,
  isLoginMode,
  isLoggedInUser,
  firstName,
  lastName,
  phone,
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
  basePrice,
  checkoutFinalPrice,
  directDiscountAmount,
  conditionalDiscountAmount,
  tehranDeliveryFee,
  otherCitiesDeliveryFee,
  freeShippingMinWeightGrams,
  currentShippingFee,
  isFreeShippingByWeight,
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

const summaryData = computed(() => ({
  items: checkoutSession.value?.items ?? [],
  blend: checkoutSession.value?.selectedBlend ?? '',
  grind: checkoutSession.value?.selectedGrind ?? '',
  weightGrams: checkoutSession.value?.selectedWeight ?? 500,
  quantity: checkoutSession.value?.quantity ?? 1,
  roastInfo: checkoutSession.value?.roastInfo ?? null,
}));

async function handleViewProfile() {
  closeAndResetModal();
  await navigateTo('/profile');
}
</script>

<template>
  <BaseModal
    :open="checkoutModalOpen"
    :show-close-button="true"
    max-width-class="sm:max-w-lg md:max-w-xl"
    content-class="p-0 max-h-[92dvh] sm:max-h-[88dvh] flex flex-col"
    @close="closeAndResetModal"
  >
    <!-- هدر مودال تسویه حساب -->
    <div
      class="px-5 py-3.5 sm:px-6 sm:py-4 border-b border-stone-800/80 bg-stone-950/40 flex items-center justify-between shrink-0"
    >
      <div class="flex items-center gap-2.5">
        <div
          class="w-10 h-10 rounded-xl bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center"
        >
          <ShoppingBag class="w-5 h-5" />
        </div>
        <div>
          <h3 class="text-base md:text-lg font-black text-stone-100">
            {{
              step === 'success'
                ? checkoutCopy.modalSuccessTitle
                : checkoutCopy.modalTitle
            }}
          </h3>
          <p class="text-[11px] md:text-xs text-stone-400 mt-0.5">
            <span v-if="step === 'user_info'">
              {{ checkoutCopy.userInfoStepDesc }}
            </span>
            <span v-else-if="step === 'shipping'">
              {{ checkoutCopy.shippingStepDesc }}
            </span>
            <span v-else-if="step === 'otp'">
              {{ checkoutCopy.otpStepDesc }}
            </span>
            <span v-else-if="step === 'success'">
              {{ checkoutCopy.successStepDesc }}
            </span>
          </p>
        </div>
      </div>

      <button
        v-if="
          step !== 'user_info' &&
          step !== 'success' &&
          !(isLoggedInUser && step === 'shipping')
        "
        type="button"
        aria-label="بازگشت به مرحله قبل"
        class="ml-8 text-stone-400 hover:text-stone-200 p-1.5 rounded-lg hover:bg-stone-800/40 transition-colors cursor-pointer"
        @click="handleBackStep"
      >
        <ArrowLeft class="w-4 h-4" />
      </button>
    </div>

    <!-- بدنه اسکرول‌پذیر مراحل -->
    <div class="flex-1 overflow-y-auto p-4 sm:p-6 overflow-x-hidden">
      <Transition name="slide-rtl" mode="out-in">
        <UserInfoStep
          v-if="step === 'user_info'"
          key="user_info"
          v-model:first-name="firstName"
          v-model:last-name="lastName"
          v-model:phone="phone"
          v-model:honeypot="honeypot"
          :final-price="checkoutFinalPrice"
          :is-login-mode="isLoginMode"
          :is-checking-phone="isCheckingPhone"
          :field-errors="fieldErrors"
          :checkout-copy="checkoutCopy"
          :summary-data="summaryData"
          @toggle-login-mode="toggleLoginMode"
          @close="closeAndResetModal"
          @submit="handleUserInfoSubmit"
        />

        <ShippingStep
          v-else-if="step === 'shipping'"
          key="shipping"
          :destination="destination"
          v-model:postal-code="postalCode"
          v-model:payment-method="paymentMethod"
          v-model:shipping-address="shippingAddress"
          v-model:coupon-code="couponCode"
          :base-price="basePrice"
          :direct-discount-amount="directDiscountAmount"
          :conditional-discount-amount="conditionalDiscountAmount"
          :payable-final-price="payableFinalPrice"
          :tehran-delivery-fee="tehranDeliveryFee"
          :other-cities-delivery-fee="otherCitiesDeliveryFee"
          :current-shipping-fee="currentShippingFee"
          :is-free-shipping-by-weight="isFreeShippingByWeight"
          :free-shipping-min-weight-grams="freeShippingMinWeightGrams"
          :is-logged-in="isLoggedInUser"
          :is-submitting="isSubmitting"
          :applied-coupon="appliedCoupon"
          :coupon-error="couponError"
          :is-applying-coupon="isApplyingCoupon"
          :field-errors="fieldErrors"
          :checkout-copy="checkoutCopy"
          @update:destination="setDestination"
          @apply-coupon="handleApplyCoupon"
          @remove-coupon="handleRemoveCoupon"
          @back="handleBackStep"
          @submit="handleShippingSubmit"
        />

        <OtpStep
          v-else-if="step === 'otp'"
          key="otp"
          :phone="phone"
          v-model:otp="otp"
          :timer="otpTimer"
          :is-submitting="isSubmitting"
          :final-price="payableFinalPrice"
          :field-errors="fieldErrors"
          :checkout-copy="checkoutCopy"
          :summary-data="summaryData"
          @resend="handleResendOtp"
          @back="handleBackStep"
          @submit="handleOtpSubmit"
        />

        <SuccessStep
          v-else-if="step === 'success'"
          key="success"
          :first-name="firstName"
          :last-name="lastName"
          :phone="phone"
          :items="confirmedOrder?.items ?? summaryData.items"
          :selected-weight="summaryData.weightGrams"
          :quantity="summaryData.quantity"
          :final-price="confirmedOrder?.finalPrice ?? payableFinalPrice"
          :tracking-code="confirmedOrder?.id ?? trackingCode"
          :payment-method="confirmedOrder?.paymentMethod ?? paymentMethod"
          :payment-status="confirmedOrder?.paymentStatus ?? 'unpaid'"
          :destination="confirmedOrder?.destination ?? destination"
          :shipping-fee="confirmedOrder?.shippingFee ?? currentShippingFee"
          :checkout-copy="checkoutCopy"
          :roast-info="summaryData.roastInfo"
          @close="closeAndResetModal"
          @view-profile="handleViewProfile"
        />
      </Transition>

      <div
        v-if="errorMessage"
        class="text-xs text-red-400 bg-red-500/10 border border-red-500/20 p-3 rounded-xl mt-4 font-bold"
      >
        {{ errorMessage }}
      </div>
    </div>
  </BaseModal>
</template>
