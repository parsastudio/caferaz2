import type { GlobalStatusBarData, CheckPhoneResponse } from '~/domain/auth.schema';
import type { ValidatedCouponResult } from '~/domain/coupon.schema';
import {
  CheckoutFormValuesSchema,
  type CheckoutSessionData,
  type DeliveryDestination,
  type OrderDto,
  type PaymentMethod,
  type TehranZone,
} from '~/domain/order.schema';
import { isValidIranianPhone, normalizePhone } from '~/core/normalizers';

export type CheckoutStep = 'user_info' | 'shipping' | 'otp' | 'success';
export type OtpPurpose = 'login' | 'checkout';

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

  const step = ref<CheckoutStep>('user_info');
  const isLoginMode = ref(false);
  const otpPurpose = ref<OtpPurpose>('checkout');
  const isLoggedInUser = ref(false);

  const firstName = ref('');
  const lastName = ref('');
  const phone = ref('');
  const destination = ref<DeliveryDestination>('tehran');
  const tehranZone = ref<TehranZone>('piroozi');
  const postalCode = ref('');
  const paymentMethod = ref<PaymentMethod>('cod');
  const shippingAddress = ref('');
  const otp = ref('');
  const honeypot = ref('');
  const formToken = ref('');

  const fieldErrors = ref<Record<string, string>>({});
  const errorMessage = ref<string | null>(null);

  const isCheckingPhone = ref(false);
  const isSubmitting = ref(false);
  const trackingCode = ref('');

  // وضعیت کوپن تخفیف
  const couponCode = ref('');
  const appliedCoupon = ref<{ code: string; discountAmount: number } | null>(
    null,
  );
  const couponError = ref<string | null>(null);
  const isApplyingCoupon = ref(false);
  const lastValidatedCouponPhone = ref('');
  const checkoutFinalPrice = ref(0);
  const directDiscountAmount = ref(0);
  const conditionalDiscountAmount = ref(0);

  // تایمر ارسال مجدد کد پیامکی
  const otpTimer = ref(120);
  let timerInterval: ReturnType<typeof setInterval> | null = null;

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

  async function ensureFormToken(): Promise<string> {
    if (formToken.value) return formToken.value;
    try {
      const res = await $fetch<{ token: string }>('/api/auth/form-token');
      formToken.value = res.token;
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
    } catch (err: unknown) {
      const fetchErr = err as { data?: { statusMessage?: string } };
      couponError.value =
        fetchErr?.data?.statusMessage || 'کد تخفیف وارد شده معتبر نیست.';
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
    } catch (err: unknown) {
      const fetchErr = err as { data?: { statusMessage?: string } };
      errorMessage.value =
        fetchErr?.data?.statusMessage || 'خطا در ارسال کد تایید پیامکی.';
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
            'این شماره همراه قبلاً ثبت‌نام نکرده است. لطفاً مشخصات خود را وارد کنید.';
          isLoginMode.value = false;
        }
      } catch (err: unknown) {
        const fetchErr = err as { data?: { statusMessage?: string } };
        errorMessage.value =
          fetchErr?.data?.statusMessage || 'خطا در بررسی شماره همراه.';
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
    } catch (err: unknown) {
      const fetchErr = err as { data?: { statusMessage?: string } };
      errorMessage.value =
        fetchErr?.data?.statusMessage || 'خطا در ثبت نهایی سفارش رخ داد.';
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
      } catch (err: unknown) {
        const fetchErr = err as { data?: { statusMessage?: string } };
        errorMessage.value =
          fetchErr?.data?.statusMessage || 'کد تایید وارد شده نادرست است.';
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
      errorMessage.value = null;
      fieldErrors.value = {};
      otp.value = '';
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
