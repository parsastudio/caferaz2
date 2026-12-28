import type { DetailedCartLine } from './useCart';

const activeTimerHandles = new Map<string, ReturnType<typeof setInterval>>();
let activeResetTimeout: ReturnType<typeof setTimeout> | null = null;

function getInitialCheckoutState() {
  return {
    step: 'user_info' as CheckoutStep,
    isLoginMode: false,
    otpPurpose: 'checkout' as OtpPurpose,
    isLoggedInUser: false,
    firstName: '',
    lastName: '',
    phone: '',
    birthDate: '',
    destination: 'tehran' as DeliveryDestination,
    postalCode: '',
    paymentMethod: 'cod' as PaymentMethod,
    shippingAddress: '',
    otp: '',
    honeypot: '',
    fieldErrors: {} as Record<string, string>,
    errorMessage: null as string | null,
    isCheckingPhone: false,
    isSubmitting: false,
    trackingCode: '',
    confirmedOrder: null as OrderDto | null,
    idempotencyKey: '',
    couponCode: '',
    appliedCoupon: null as { code: string; discountAmount: number } | null,
    couponError: null as string | null,
    isApplyingCoupon: false,
    lastValidatedCouponPhone: '',
    checkoutFinalPrice: 0,
    directDiscountAmount: 0,
    conditionalDiscountAmount: 0,
    otpTimer: 120,
  };
}

export function useCheckoutFlow() {
  const { currentUser, setAuthStatus } = useAuthState();
  const {
    mainProduct,
    espressoConfig,
    siteContent,
    shippingConfig,
    catalogItemsById,
    serverTodayStr,
  } = useSiteData();
  const {
    detailedLines,
    priceMetrics: cartPriceMetrics,
    updateCustomBlendGrind,
    applyGrindToAllCustomBlends,
    toApiCartItems,
    clearCart,
  } = useCart();
  const { ensureFormToken } = useFormToken('caferaz_checkout_form_token');
  const toast = useToast();
  const { checkoutModalOpen } = useCheckoutState();

  const state = useState('caferaz_checkout_state', getInitialCheckoutState);
  const {
    step,
    isLoginMode,
    otpPurpose,
    isLoggedInUser,
    firstName,
    lastName,
    phone,
    birthDate,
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
    idempotencyKey,
    couponCode,
    appliedCoupon,
    couponError,
    isApplyingCoupon,
    lastValidatedCouponPhone,
    checkoutFinalPrice,
    directDiscountAmount,
    conditionalDiscountAmount,
    otpTimer,
  } = toRefs(state.value);

  const timerScopeKey = `checkout_${Math.random().toString(36).slice(2, 9)}`;

  function stopOtpTimer() {
    const handle = activeTimerHandles.get(timerScopeKey);
    if (handle) {
      clearInterval(handle);
      activeTimerHandles.delete(timerScopeKey);
    }
  }

  function startOtpTimer(seconds = 120) {
    stopOtpTimer();
    otpTimer.value = seconds;
    if (import.meta.client) {
      const handle = setInterval(() => {
        if (otpTimer.value > 0) {
          otpTimer.value -= 1;
        } else {
          stopOtpTimer();
        }
      }, 1000);
      activeTimerHandles.set(timerScopeKey, handle);
    }
  }

  onScopeDispose(() => {
    stopOtpTimer();
  });

  function syncPricesFromCart() {
    appliedCoupon.value = null;
    couponCode.value = '';
    couponError.value = null;
    lastValidatedCouponPhone.value = '';
    checkoutFinalPrice.value = cartPriceMetrics.value.finalPrice;
    directDiscountAmount.value = cartPriceMetrics.value.directDiscountAmount;
    conditionalDiscountAmount.value =
      cartPriceMetrics.value.conditionalDiscountAmount;
  }

  watch(couponCode, () => {
    if (couponError.value) {
      couponError.value = null;
    }
  });

  watch(phone, (nextPhone) => {
    if (appliedCoupon.value && lastValidatedCouponPhone.value) {
      const clean = normalizePhone(nextPhone);
      if (
        !isValidIranianPhone(clean) ||
        clean !== lastValidatedCouponPhone.value
      ) {
        syncPricesFromCart();
      }
    }
  });

  watch(
    checkoutModalOpen,
    (isOpen) => {
      if (isOpen && activeResetTimeout) {
        clearTimeout(activeResetTimeout);
        activeResetTimeout = null;
      }
      if (isOpen) {
        syncPricesFromCart();
        idempotencyKey.value =
          typeof crypto !== 'undefined' &&
          typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `ord_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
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

  const availableGrinds = computed<EspressoGrindOptionDto[]>(() => {
    const dbGrinds = espressoConfig.value?.grinds ?? [];
    if (dbGrinds.length > 0) return dbGrinds;
    return siteContent.value.product.grinds.map((g, idx) => ({
      id: `fb_g_${idx}`,
      productId: '',
      title: g.value,
      description: g.desc,
      isActive: true,
      sortOrder: idx,
    }));
  });

  const summaryLines = computed<DetailedCartLine[]>(() => detailedLines.value);
  const basePrice = computed(() => cartPriceMetrics.value.basePrice);
  const roastInfo = computed(() =>
    getRoastDateDisplayInfo(
      mainProduct.value?.lastRoastDate,
      serverTodayStr.value,
    ),
  );

  const shippingResolution = computed(() =>
    resolveOrderShipping({
      orderSubtotal: checkoutFinalPrice.value,
      freeShippingEnabled: shippingConfig.value.freeShippingEnabled,
      freeShippingMinAmount: shippingConfig.value.freeShippingMinAmount,
    }),
  );

  const payableFinalPrice = computed(() => checkoutFinalPrice.value);

  function setDestination(nextDest: DeliveryDestination) {
    destination.value = nextDest;
    paymentMethod.value = nextDest === 'other' ? 'online' : 'cod';
  }

  function handleRemoveCoupon() {
    syncPricesFromCart();
  }

  async function handleApplyCoupon() {
    const cleanCode = couponCode.value.trim().toUpperCase();
    const apiItems = toApiCartItems();
    if (!cleanCode || apiItems.length === 0 || isApplyingCoupon.value) return;

    isApplyingCoupon.value = true;
    couponError.value = null;

    try {
      const res = await $fetch<ValidatedCouponResult>('/api/coupons/validate', {
        method: 'POST',
        body: {
          code: cleanCode,
          phone: normalizePhone(phone.value) || null,
          cartItems: apiItems,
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
      const res = await $fetch<{ success: boolean; message?: string }>(
        '/api/auth/send-otp',
        {
          method: 'POST',
          body: {
            phone: targetPhone,
            honeypot: honeypot.value,
            formToken: token,
          },
        },
      );
      if (res?.message?.includes('کد تستی')) {
        toast.info(res.message);
      }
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

        if (checkRes.registered) {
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

    isCheckingPhone.value = true;
    try {
      otpPurpose.value = 'checkout';
      const sent = await sendOtpChallenge(cleanPhone);
      if (sent) {
        step.value = 'otp';
      }
    } finally {
      isCheckingPhone.value = false;
    }
  }

  async function executeOrderSubmission(otpCode?: string) {
    const apiItems = toApiCartItems();
    if (apiItems.length === 0 || isSubmitting.value) return;

    isSubmitting.value = true;
    errorMessage.value = null;

    const cleanPhone = normalizePhone(phone.value);
    const fullName =
      `${firstName.value.trim()} ${lastName.value.trim()}`.trim() ||
      'کاربر کافه راز';

    const submittedLines = [...detailedLines.value];

    try {
      const res = await $fetch<{
        success: boolean;
        order: OrderDto;
        authStatus: GlobalStatusBarData;
      }>('/api/orders', {
        method: 'POST',
        body: {
          cartItems: apiItems,
          customerName: fullName,
          customerPhone: cleanPhone,
          customerBirthDate: birthDate.value.trim() || undefined,
          customerAddress: shippingAddress.value.trim(),
          destination: destination.value,
          postalCode: postalCode.value.trim() || undefined,
          paymentMethod: paymentMethod.value,
          otp: otpCode,
          appliedCouponCode: appliedCoupon.value?.code ?? null,
          idempotencyKey: idempotencyKey.value || undefined,
        },
      });

      if (res.authStatus) {
        setAuthStatus(res.authStatus);
      }

      // به‌روزرسانی خوش‌بینانه موجودی محلی
      if (mainProduct.value) {
        const deductedBeans = aggregateBeanRequirements(
          submittedLines
            .filter((l) => l.itemType === 'custom_blend')
            .map((l) => ({
              weightGrams: l.weightGrams,
              quantity: l.quantity,
              arabicaPct: l.arabicaPct ?? 50,
              robustaPct: l.robustaPct ?? 50,
            })),
        );
        if (
          deductedBeans.arabicaGrams > 0 ||
          deductedBeans.robustaGrams > 0
        ) {
          mainProduct.value = {
            ...mainProduct.value,
            stockArabicaGrams: Math.max(
              0,
              mainProduct.value.stockArabicaGrams - deductedBeans.arabicaGrams,
            ),
            stockRobustaGrams: Math.max(
              0,
              mainProduct.value.stockRobustaGrams - deductedBeans.robustaGrams,
            ),
          };
        }
      }

      const nextCatalogMap = { ...catalogItemsById.value };
      for (const line of submittedLines) {
        if (
          line.itemType === 'standard_sku' &&
          line.catalogItemId &&
          nextCatalogMap[line.catalogItemId]?.trackStock
        ) {
          const prev = nextCatalogMap[line.catalogItemId]!;
          nextCatalogMap[line.catalogItemId] = {
            ...prev,
            stockCount: Math.max(0, prev.stockCount - line.quantity),
          };
        }
      }
      catalogItemsById.value = nextCatalogMap;

      clearCart();
      confirmedOrder.value = res.order;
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

    const errors: Record<string, string> = {};
    const parsedAddr =
      CheckoutFormValuesSchema.innerType().shape.shippingAddress.safeParse(
        shippingAddress.value,
      );
    if (!parsedAddr.success) {
      errors.shippingAddress =
        parsedAddr.error.issues[0]?.message ||
        'لطفاً آدرس دقیق محل تحویل را وارد کنید.';
    }
    if (destination.value === 'other') {
      const cleanPostal = postalCode.value.trim();
      if (!/^[0-9]{10}$/.test(cleanPostal)) {
        errors.postalCode =
          'برای ارسال با پست پیشتاز، کد پستی دقیق ۱۰ رقمی الزامی است.';
      }
    }
    const hasMissingGrind = detailedLines.value.some(
      (line) => line.itemType === 'custom_blend' && !line.grind?.trim(),
    );
    if (hasMissingGrind) {
      errors.grind =
        'لطفاً نوع آسیاب را برای تمام بسته‌های قهوه اسپرسو انتخاب کنید.';
    }
    if (Object.keys(errors).length > 0) {
      fieldErrors.value = errors;
      return;
    }

    await executeOrderSubmission();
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

    isSubmitting.value = true;
    try {
      const res = await $fetch<{
        success: boolean;
        user: UserDto;
        authStatus: GlobalStatusBarData;
      }>('/api/auth/verify-phone', {
        method: 'POST',
        body: {
          phone: normalizePhone(phone.value),
          otp: cleanOtp,
          firstName: firstName.value.trim() || undefined,
          lastName: lastName.value.trim() || undefined,
          birthDate: birthDate.value.trim() || undefined,
          isLoginMode: otpPurpose.value === 'login',
        },
      });

      if (res.user) {
        const parts = res.user.name.trim().split(/\s+/);
        firstName.value = parts[0] || firstName.value;
        lastName.value = parts.slice(1).join(' ') || lastName.value;
        if (!shippingAddress.value && res.user.address) {
          shippingAddress.value = res.user.address;
        }
        if (res.user.birthDate) {
          birthDate.value = res.user.birthDate;
        }
      }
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
      stopOtpTimer();
      step.value = 'user_info';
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
    if (activeResetTimeout) {
      clearTimeout(activeResetTimeout);
    }
    activeResetTimeout = setTimeout(() => {
      activeResetTimeout = null;
      if (!checkoutModalOpen.value) {
        Object.assign(state.value, getInitialCheckoutState());
      }
    }, 250);
  }

  return {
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
  };
}
