export function useCoffeeCustomizer(
  product: Ref<ProductDto | null>,
  activeCoupons: Ref<PublicCouponDto[]>,
  serverTodayStr: Ref<string>,
) {
  const { siteContent } = useSiteData();
  const toast = useToast();

  const selectedWeight = useState<number>('caferaz_sel_weight', () => 500);
  const isCustomWeight = useState<boolean>('caferaz_sel_is_custom', () => false);
  const customWeightVal = useState<number>('caferaz_sel_custom_val', () => 500);
  const selectedBlend = useState<string>(
    'caferaz_sel_blend',
    () => STATIC_BLENDS[0]?.value ?? '۵۰٪ روبوستا / ۵۰٪ عربیکا',
  );
  const selectedGrind = useState<string>(
    'caferaz_sel_grind',
    () => STATIC_GRINDS[0]?.value ?? 'دانه کامل (آسیاب نشده)',
  );
  const quantity = useState<number>('caferaz_sel_qty', () => 1);
  const { checkoutModalOpen, checkoutSession, draftPacks } = useCheckoutState();

  const blendProfile = computed(() =>
    getBlendProfile(selectedBlend.value, siteContent.value.product.blends),
  );

  const computedWeight = computed(() =>
    isCustomWeight.value
      ? Math.max(500, customWeightVal.value || 500)
      : Math.max(500, selectedWeight.value),
  );

  const allSelectedItems = computed<OrderPackageItemInput[]>(() => [
    ...draftPacks.value.map((p) => ({
      weightGrams: p.weightGrams,
      quantity: p.quantity,
      blend: p.blend,
      grind: p.grind,
    })),
    {
      weightGrams: computedWeight.value,
      quantity: quantity.value,
      blend: selectedBlend.value,
      grind: selectedGrind.value,
    },
  ]);

  const totalCombinedWeightGrams = computed(() =>
    allSelectedItems.value.reduce(
      (sum, item) => sum + item.weightGrams * item.quantity,
      0,
    ),
  );

  const totalPackagesCount = computed(() =>
    allSelectedItems.value.reduce((sum, item) => sum + item.quantity, 0),
  );

  const priceMetrics = computed(() => {
    if (!product.value) {
      return {
        basePrice: 0,
        directDiscountAmount: 0,
        conditionalDiscountAmount: 0,
        userCouponDiscountAmount: 0,
        finalPrice: 0,
      };
    }

    return calculateCartPriceMetrics({
      pricing: product.value.pricing,
      lines: allSelectedItems.value.map((item) => {
        const profile = getBlendProfile(
          item.blend,
          siteContent.value.product.blends,
        );
        return {
          itemType: 'custom_blend' as const,
          sectionId: product.value!.sectionId ?? null,
          productId: product.value!.id,
          weightGrams: item.weightGrams,
          quantity: item.quantity,
          arabicaPct: profile.arabica,
          robustaPct: profile.robusta,
        };
      }),
      activeCoupons: activeCoupons.value,
      serverTodayStr: serverTodayStr.value,
    });
  });

  const draftBeanUsage = computed(() =>
    aggregateBeanRequirements(
      draftPacks.value.map((p) => {
        const profile = getBlendProfile(
          p.blend,
          siteContent.value.product.blends,
        );
        return {
          weightGrams: p.weightGrams,
          quantity: p.quantity,
          arabicaPct: profile.arabica,
          robustaPct: profile.robusta,
        };
      }),
    ),
  );

  const availableArabicaForCurrent = computed(() =>
    Math.max(
      0,
      (product.value?.stockArabicaGrams ?? DEFAULT_STOCK_ARABICA_GRAMS) -
        draftBeanUsage.value.arabicaGrams,
    ),
  );

  const availableRobustaForCurrent = computed(() =>
    Math.max(
      0,
      (product.value?.stockRobustaGrams ?? DEFAULT_STOCK_ROBUSTA_GRAMS) -
        draftBeanUsage.value.robustaGrams,
    ),
  );

  const remainingStockCount = computed(() =>
    calculateMaxPacksForBlend({
      stockArabicaGrams: availableArabicaForCurrent.value,
      stockRobustaGrams: availableRobustaForCurrent.value,
      weightGrams: computedWeight.value,
      arabicaPct: blendProfile.value.arabica,
      robustaPct: blendProfile.value.robusta,
    }),
  );

  const isOutOfStock = computed(() => {
    const arabicaStock =
      product.value?.stockArabicaGrams ?? DEFAULT_STOCK_ARABICA_GRAMS;
    const robustaStock =
      product.value?.stockRobustaGrams ?? DEFAULT_STOCK_ROBUSTA_GRAMS;
    if (draftPacks.value.length > 0 && remainingStockCount.value <= 0) {
      return (
        draftBeanUsage.value.arabicaGrams > arabicaStock ||
        draftBeanUsage.value.robustaGrams > robustaStock
      );
    }
    return (
      quantity.value > remainingStockCount.value ||
      remainingStockCount.value <= 0
    );
  });

  const roastInfo = computed(() =>
    getRoastDateDisplayInfo(
      product.value?.lastRoastDate,
      serverTodayStr.value,
    ),
  );

  function selectPresetWeight(weight: number) {
    isCustomWeight.value = false;
    selectedWeight.value = weight;
    quantity.value = 1;
  }

  function enableCustomWeight() {
    isCustomWeight.value = true;
    if (customWeightVal.value < 500) {
      customWeightVal.value = 500;
    }
    quantity.value = 1;
  }

  function updateCustomWeight(val: number) {
    const clamped = Math.min(Math.max(0, val), 50000);
    customWeightVal.value = clamped;
  }

  function normalizeCustomWeightOnBlur() {
    if (customWeightVal.value < 500) {
      customWeightVal.value = 500;
    }
  }

  function addCurrentAsDraftPack() {
    if (isOutOfStock.value) return;

    const existingIdx = draftPacks.value.findIndex(
      (p) =>
        p.weightGrams === computedWeight.value &&
        p.blend === selectedBlend.value &&
        p.grind === selectedGrind.value,
    );

    if (existingIdx !== -1) {
      const target = draftPacks.value[existingIdx]!;
      draftPacks.value = draftPacks.value.map((p, idx) =>
        idx === existingIdx ? { ...p, quantity: target.quantity + quantity.value } : p,
      );
    } else {
      draftPacks.value = [
        ...draftPacks.value,
        {
          id: `pack_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          weightGrams: computedWeight.value,
          quantity: quantity.value,
          blend: selectedBlend.value,
          grind: selectedGrind.value,
        },
      ];
    }

    quantity.value = 1;
    toast.success('بسته به سفارش اضافه شد. اکنون می‌توانید بسته بعدی را تنظیم کنید.');
  }

  function removeDraftPack(id: string) {
    draftPacks.value = draftPacks.value.filter((p) => p.id !== id);
  }

  function openCheckoutModal() {
    if (!product.value || isOutOfStock.value) return;

    const itemsToCheckout =
      draftPacks.value.length > 0 && remainingStockCount.value <= 0
        ? draftPacks.value.map((p) => ({
            weightGrams: p.weightGrams,
            quantity: p.quantity,
            blend: p.blend,
            grind: p.grind,
          }))
        : allSelectedItems.value;

    const checkoutWeight = itemsToCheckout.reduce(
      (sum, item) => sum + item.weightGrams * item.quantity,
      0,
    );
    const checkoutQty = itemsToCheckout.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );
    const checkoutMetrics = calculateCartPriceMetrics({
      pricing: product.value.pricing,
      lines: itemsToCheckout.map((item) => {
        const profile = getBlendProfile(
          item.blend,
          siteContent.value.product.blends,
        );
        return {
          itemType: 'custom_blend' as const,
          sectionId: product.value!.sectionId ?? null,
          productId: product.value!.id,
          weightGrams: item.weightGrams,
          quantity: item.quantity,
          arabicaPct: profile.arabica,
          robustaPct: profile.robusta,
        };
      }),
      activeCoupons: activeCoupons.value,
      serverTodayStr: serverTodayStr.value,
    });

    checkoutSession.value = {
      productId: product.value.id,
      items: itemsToCheckout,
      selectedWeight: checkoutWeight,
      selectedBlend: selectedBlend.value,
      selectedGrind: selectedGrind.value,
      quantity: checkoutQty,
      finalPrice: checkoutMetrics.finalPrice,
      basePrice: checkoutMetrics.basePrice,
      directDiscountAmount: checkoutMetrics.directDiscountAmount,
      conditionalDiscountAmount: checkoutMetrics.conditionalDiscountAmount,
      tehranDeliveryFee:
        product.value.tehranDeliveryFee ?? DEFAULT_TEHRAN_DELIVERY_FEE,
      otherCitiesDeliveryFee:
        product.value.otherCitiesDeliveryFee ?? DEFAULT_OTHER_CITIES_DELIVERY_FEE,
      roastInfo: roastInfo.value,
    };
    checkoutModalOpen.value = true;
  }

  return {
    selectedWeight,
    isCustomWeight,
    customWeightVal,
    selectedBlend,
    selectedGrind,
    quantity,
    draftPacks,
    allSelectedItems,
    totalCombinedWeightGrams,
    totalPackagesCount,
    blendProfile,
    computedWeight,
    priceMetrics,
    remainingStockCount,
    isOutOfStock,
    roastInfo,
    checkoutModalOpen,
    checkoutSession,
    selectPresetWeight,
    enableCustomWeight,
    updateCustomWeight,
    normalizeCustomWeightOnBlur,
    addCurrentAsDraftPack,
    removeDraftPack,
    openCheckoutModal,
  };
}
