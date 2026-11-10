import type { GlobalStatusBarData, CheckPhoneResponse } from '~/domain/auth.schema';
import type { ValidatedCouponResult } from '~/domain/coupon.schema';
import {
  CheckoutFormValuesSchema,
  type CheckoutSessionData,
  type CheckoutStep,
  type DeliveryDestination,
  type OrderDto,
  type OtpPurpose,
  type PaymentMethod,
  type TehranZone,
} from '~/domain/order.schema';
import {
  extractErrorMessage,
  isValidIranianPhone,
  normalizePhone,
} from '~/core/normalizers';

let timerInterval: ReturnType<typeof setInterval> | null = null;

export function useCheckoutFlow() {
  const { currentUser, setAuthStatus } = useAuthState();
  const { mainProduct } = useSiteData();

  const checkoutModalOpen = useState<boolean>(
    'caferaz_checkout_modal_open',
    () => false,
  );
  const checkoutSession = useState<CheckoutSessionData | null>(
    'caferaz_checkout_session',
    () => null,
  );

  const step = useState<CheckoutStep>('caferaz_checkout_step', () => 'user_info');
  const isLoginMode = useState<boolean>('caferaz_checkout_login_mode', () => false);
  const otpPurpose = useState<OtpPurpose>('caferaz_checkout_otp_purpose', () => 'checkout');
  const isLoggedInUser = useState<boolean>('caferaz_checkout_is_logged_in', () => false);

  const firstName = useState<string>('caferaz_checkout_first_name', () => '');
  const lastName = useState<string>('caferaz_checkout_last_name', () => '');
  const phone = useState<string>('caferaz_checkout_phone', () => '');
  const destination = useState<DeliveryDestination>('caferaz_checkout_dest', () => 'tehran');
  const tehranZone = useState<TehranZone>('caferaz_checkout_zone', () => 'piroozi');
  const postalCode = useState<string>('caferaz_checkout_postal', () => '');
  const paymentMethod = useState<PaymentMethod>('caferaz_checkout_pay_method', () => 'cod');
  const shippingAddress = useState<string>('caferaz_checkout_address', () => '');
  const otp = useState<string>('caferaz_checkout_otp', () => '');
  const honeypot = useState<string>('caferaz_checkout_honeypot', () => '');
  const formToken = useState<string>('caferaz_checkout_form_token', () => '');
  const formTokenIssuedAt = useState<number>('caferaz_checkout_token_ts', () => 0);

  const fieldErrors = useState<Record<string, string>>('caferaz_checkout_errors', () => ({}));
  const errorMessage = useState<string | null>('caferaz_checkout_err_msg', () => null);

  const isCheckingPhone = useState<boolean>('caferaz_checkout_checking_phone', () => false);
  const isSubmitting = useState<boolean>('caferaz_checkout_submitting', () => false);
  const trackingCode = useState<string>('caferaz_checkout_tracking', () => '');

  const couponCode = useState<string>('caferaz_checkout_coupon_code', () => '');
  const appliedCoupon = useState<{ code: string; discountAmount: number } | null>(
    'caferaz_checkout_applied_coupon',
    () => null,
  );
  const couponError = useState<string | null>('caferaz_checkout_coupon_err', () => null);
  const isApplyingCoupon = useState<boolean>('caferaz_checkout_applying_coupon', () => false);
  const lastValidatedCouponPhone = useState<string>('caferaz_checkout_coupon_phone', () => '');
  const checkoutFinalPrice = useState<number>('caferaz_checkout_final_price', () => 0);
  const directDiscountAmount = useState<number>('caferaz_checkout_direct_disc', () => 0);
  const conditionalDiscountAmount = useState<number>('caferaz_checkout_cond_disc', () => 0);

  const otpTimer = useState<number>('caferaz_checkout_otp_timer', () => 120);

  function stopOtpTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function startOtpTimer(seconds = 120) {
    stopOtpTimer();
    otpTimer.value = seconds;
    if (import.meta.client) {
      timerInterval = setInterval(() => {
        if (otpTimer.value > 0) {
          otpTimer.value -= 1;
        } else {
          stopOtpTimer();
        }
      }, 1000);
    }
  }

  onScopeDispose(() => {
    stopOtpTimer();
  });

  async function ensureFormToken(forceRefresh = false): Promise<string> {
    const now = Date.now();
    const isFresh =
      formToken.value &&
      formTokenIssuedAt.value > 0 &&
      now - formTokenIssuedAt.value < 8 * 60 * 1000;

    if (!forceRefresh && isFresh) {
      return formToken.value;
    }
    try {
      const res = await $fetch<{ token: string }>('/api/auth/form-token');
      formToken.value = res.token;
      formTokenIssuedAt.value = Date.now();
      return res.token;
    } catch {
      return '';
    }
  }

  function syncPricesFromSession(session: CheckoutSessionData | null) {
    appliedCoupon.value = null;
    couponCode.value = '';
    couponError.value = null;
    lastValidatedCouponPhone.value = '';
    checkoutFinalPrice.value = session?.finalPrice ?? 0;
    directDiscountAmount.value = session?.directDiscountAmount ?? 0;
    conditionalDiscountAmount.value = session?.conditionalDiscountAmount ?? 0;
  }

  // اگر کاربر پس از اعمال کوپن شماره موبایل خود را تغییر داد، کوپن قبلی را باطل کن تا با محدودیت یکبار مصرف شماره جدید تداخل نکند
  watch(phone, (nextPhone) => {
    if (appliedCoupon.value) {
      const clean = normalizePhone(nextPhone);
      if (
        isValidIranianPhone(clean) &&
        lastValidatedCouponPhone.value &&
        clean !== lastValidatedCouponPhone.value
      ) {
        syncPricesFromSession(checkoutSession.value);
      }
    }
  });

  watch(
    [checkoutModalOpen, checkoutSession],
    ([isOpen, session]) => {
      if (isOpen && session) {
        syncPricesFromSession(session);
        errorMessage.value = null;
        fieldErrors.value = {};
        void ensureFormToken();

        if (currentUser.value) {
          isLoggedInUser.value = true;
          const parts = currentUser.value.name.trim().split(/\s+/);
          firstName.value = parts[0] || '';
          lastName.value = parts.slice(1).join(' ') || '';
          phone.value = currentUser.value.phone;
          shippingAddress.value = currentUser.value.address || '';
          step.value = 'shipping';
        } else {
          isLoggedInUser.value = false;
          step.value = 'user_info';
        }
      }
    },
    { immediate: true },
  );

  const basePrice = computed(() => checkoutSession.value?.basePrice ?? 0);
  const tehranDeliveryFee = computed(
    () => checkoutSession.value?.tehranDeliveryFee ?? 70000,
  );

  const currentShippingFee = computed(() => {
    if (destination.value === 'other') return 0;
    return tehranZone.value === 'other_tehran' ? tehranDeliveryFee.value : 0;
  });

  const payableFinalPrice = computed(
    () => checkoutFinalPrice.value + currentShippingFee.value,
  );

  function setDestination(nextDest: DeliveryDestination) {
    destination.value = nextDest;
    paymentMethod.value = nextDest === 'other' ? 'online' : 'cod';
  }

  function handleRemoveCoupon() {
    syncPricesFromSession(checkoutSession.value);
  }

  async function handleApplyCoupon() {
    const cleanCode = couponCode.value.trim().toUpperCase();
    if (!cleanCode || !checkoutSession.value || isApplyingCoupon.value) return;

    isApplyingCoupon.value = true;
    couponError.value = null;

    try {
      const res = await $fetch<ValidatedCouponResult>('/api/coupons/validate', {
        method: 'POST',
        body: {
          code: cleanCode,
          phone: normalizePhone(phone.value) || null,
          productId: checkoutSession.value.productId,
          weightGrams: checkoutSession.value.selectedWeight,
          quantity: checkoutSession.value.quantity,
          blend: checkoutSession.value.selectedBlend,
        },
      });

      appliedCoupon.value = {
        code: res.code,
        discountAmount: res.discountAmount,
      };
      lastValidatedCouponPhone.value = normalizePhone(phone.value);
      checkoutFinalPrice.value = res.finalPrice;
      directDiscountAmount.value = res.directDiscountAmount;
      conditionalDiscountAmount.value = res.conditionalDiscountAmount;
    } catch (err) {
      couponError.value = extractErrorMessage(
        err,
        'کد تخفیف وارد شده معتبر نیست.',
      );
    } finally {
      isApplyingCoupon.value = false;
    }
  }

  async function sendOtpChallenge(targetPhone: string): Promise<boolean> {
    const token = await ensureFormToken();
    try {
      await $fetch('/api/auth/send-otp', {
        method: 'POST',
        body: {
          phone: targetPhone,
          honeypot: honeypot.value,
          formToken: token,
        },
      });
      otp.value = '';
      startOtpTimer(120);
      return true;
    } catch (err) {
      errorMessage.value = extractErrorMessage(
        err,
        'خطا در ارسال کد تایید پیامکی.',
      );
      void ensureFormToken(true);
      return false;
    }
  }

  async function handleUserInfoSubmit() {
    if (isCheckingPhone.value || isSubmitting.value) return;
    errorMessage.value = null;
    fieldErrors.value = {};

    const cleanPhone = normalizePhone(phone.value);
    phone.value = cleanPhone;

    if (!isValidIranianPhone(cleanPhone)) {
      fieldErrors.value = {
        phone: 'لطفاً یک شماره موبایل معتبر (مانند ۰۹۱۲۳۴۵۶۷۸۹) وارد کنید.',
      };
      return;
    }

    if (isLoginMode.value) {
      isCheckingPhone.value = true;
      try {
        const checkRes = await $fetch<CheckPhoneResponse>(
          '/api/auth/check-phone',
          {
            method: 'POST',
            body: { phone: cleanPhone },
          },
        );

        if (checkRes.registered && checkRes.user) {
          const parts = checkRes.user.name.trim().split(/\s+/);
          firstName.value = parts[0] || '';
          lastName.value = parts.slice(1).join(' ') || '';
          shippingAddress.value = checkRes.user.address || '';
          otpPurpose.value = 'login';

          const sent = await sendOtpChallenge(cleanPhone);
          if (sent) {
            step.value = 'otp';
          }
        } else {
          errorMessage.value =
            'این شماره همراه قبلاً ثبت‌نام نکرده است. لطفاً ثبت‌نام کنید.';
        }
      } catch (err) {
        errorMessage.value = extractErrorMessage(
          err,
          'خطا در بررسی شماره همراه.',
        );
      } finally {
        isCheckingPhone.value = false;
      }
      return;
    }

    const errors: Record<string, string> = {};
    if (firstName.value.trim().length < 2) {
      errors.firstName = 'نام باید حداقل ۲ حرف باشد.';
    }
    if (lastName.value.trim().length < 2) {
      errors.lastName = 'نام خانوادگی باید حداقل ۲ حرف باشد.';
    }

    if (Object.keys(errors).length > 0) {
      fieldErrors.value = errors;
      return;
    }

    otpPurpose.value = 'checkout';
    step.value = 'shipping';
  }

  async function executeOrderSubmission(otpCode?: string) {
    if (!checkoutSession.value || isSubmitting.value) return;
    isSubmitting.value = true;
    errorMessage.value = null;

    const cleanPhone = normalizePhone(phone.value);
    const fullName =
      `${firstName.value.trim()} ${lastName.value.trim()}`.trim() ||
      'کاربر کافه راز';

    try {
      const res = await $fetch<{
        success: boolean;
        order: OrderDto;
        authStatus: GlobalStatusBarData;
      }>('/api/orders', {
        method: 'POST',
        body: {
          productId: checkoutSession.value.productId,
          weightGrams: checkoutSession.value.selectedWeight,
          quantity: checkoutSession.value.quantity,
          blend: checkoutSession.value.selectedBlend,
          grind: checkoutSession.value.selectedGrind,
          customerName: fullName,
          customerPhone: cleanPhone,
          customerAddress: shippingAddress.value.trim(),
          destination: destination.value,
          tehranZone: tehranZone.value,
          postalCode: postalCode.value.trim() || undefined,
          paymentMethod: paymentMethod.value,
          otp: otpCode,
          appliedCouponCode: appliedCoupon.value?.code ?? null,
        },
      });

      if (res.authStatus) {
        setAuthStatus(res.authStatus);
      }

      if (mainProduct.value) {
        const deducted =
          checkoutSession.value.selectedWeight * checkoutSession.value.quantity;
        mainProduct.value = {
          ...mainProduct.value,
          stockGrams: Math.max(0, mainProduct.value.stockGrams - deducted),
        };
      }

      trackingCode.value = res.order.id;
      stopOtpTimer();
      step.value = 'success';
    } catch (err) {
      errorMessage.value = extractErrorMessage(
        err,
        'خطا در ثبت نهایی سفارش رخ داد.',
      );
    } finally {
      isSubmitting.value = false;
    }
  }

  async function handleShippingSubmit() {
    if (isSubmitting.value) return;
    errorMessage.value = null;
    fieldErrors.value = {};

    const parsed = CheckoutFormValuesSchema.shape.shippingAddress.safeParse(
      shippingAddress.value,
    );
    if (!parsed.success) {
      fieldErrors.value = {
        shippingAddress:
          parsed.error.issues[0]?.message ||
          'لطفاً آدرس دقیق محل تحویل را وارد کنید.',
      };
      return;
    }

    if (isLoggedInUser.value) {
      await executeOrderSubmission();
      return;
    }

    isSubmitting.value = true;
    try {
      const sent = await sendOtpChallenge(normalizePhone(phone.value));
      if (sent) {
        otpPurpose.value = 'checkout';
        step.value = 'otp';
      }
    } finally {
      isSubmitting.value = false;
    }
  }

  async function handleOtpSubmit() {
    if (isSubmitting.value) return;
    errorMessage.value = null;
    fieldErrors.value = {};

    const cleanOtp = otp.value.trim();
    if (!/^[0-9]{4}$/.test(cleanOtp)) {
      fieldErrors.value = {
        otp: 'کد تایید ۴ رقمی عددی را به درستی وارد کنید.',
      };
      return;
    }

    if (otpPurpose.value === 'login') {
      isSubmitting.value = true;
      try {
        const res = await $fetch<{
          success: boolean;
          authStatus: GlobalStatusBarData;
        }>('/api/auth/login-otp', {
          method: 'POST',
          body: {
            phone: normalizePhone(phone.value),
            otp: cleanOtp,
          },
        });

        if (res.authStatus) {
          setAuthStatus(res.authStatus);
        }
        isLoggedInUser.value = true;
        isLoginMode.value = false;
        otp.value = '';
        stopOtpTimer();
        step.value = 'shipping';
      } catch (err) {
        errorMessage.value = extractErrorMessage(
          err,
          'کد تایید وارد شده نادرست است.',
        );
      } finally {
        isSubmitting.value = false;
      }
    } else {
      await executeOrderSubmission(cleanOtp);
    }
  }

  async function handleResendOtp() {
    if (otpTimer.value > 0 || isSubmitting.value) return;
    isSubmitting.value = true;
    errorMessage.value = null;
    try {
      await sendOtpChallenge(normalizePhone(phone.value));
    } finally {
      isSubmitting.value = false;
    }
  }

  function handleBackStep() {
    errorMessage.value = null;
    fieldErrors.value = {};
    if (step.value === 'shipping') {
      step.value = 'user_info';
    } else if (step.value === 'otp') {
      step.value = otpPurpose.value === 'login' ? 'user_info' : 'shipping';
    }
  }

  function toggleLoginMode() {
    errorMessage.value = null;
    fieldErrors.value = {};
    isLoginMode.value = !isLoginMode.value;
  }

  function closeAndResetModal() {
    checkoutModalOpen.value = false;
    stopOtpTimer();
    setTimeout(() => {
      step.value = 'user_info';
      isLoginMode.value = false;
      otpPurpose.value = 'checkout';
      isLoggedInUser.value = false;
      firstName.value = '';
      lastName.value = '';
      phone.value = '';
      destination.value = 'tehran';
      tehranZone.value = 'piroozi';
      postalCode.value = '';
      paymentMethod.value = 'cod';
      shippingAddress.value = '';
      otp.value = '';
      honeypot.value = '';
      errorMessage.value = null;
      fieldErrors.value = {};
      syncPricesFromSession(null);
    }, 250);
  }

  return {
    checkoutModalOpen,
    checkoutSession,
    step,
    isLoginMode,
    otpPurpose,
    isLoggedInUser,
    firstName,
    lastName,
    phone,
    destination,
    tehranZone,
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
    couponCode,
    appliedCoupon,
    couponError,
    isApplyingCoupon,
    basePrice,
    checkoutFinalPrice,
    directDiscountAmount,
    conditionalDiscountAmount,
    tehranDeliveryFee,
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
  };
}
