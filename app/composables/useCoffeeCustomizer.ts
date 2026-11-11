export function useCoffeeCustomizer(
  product: Ref<ProductDto | null>,
  activeCoupons: Ref<PublicCouponDto[]>,
  serverTodayStr: Ref<string>,
) {
  const { siteContent } = useSiteData();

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
  const draftPacks = useState<CustomizerDraftPack[]>(
    'caferaz_draft_packs',
    () => [],
  );

  const checkoutModalOpen = useState<boolean>(
    'caferaz_checkout_modal_open',
    () => false,
  );
  const checkoutSession = useState<CheckoutSessionData | null>(
    'caferaz_checkout_session',
    () => null,
  );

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

    return calculateMultiItemPriceMetrics({
      productId: product.value.id,
      pricing: product.value.pricing,
      items: allSelectedItems.value,
      blendsList: siteContent.value.product.blends,
      activeCoupons: activeCoupons.value,
      serverTodayStr: serverTodayStr.value,
    });
  });

  const draftWeightGrams = computed(() =>
    draftPacks.value.reduce((sum, p) => sum + p.weightGrams * p.quantity, 0),
  );

  const availableGramsForCurrent = computed(() =>
    Math.max(
      0,
      (product.value?.stockGrams ?? DEFAULT_STOCK_GRAMS) -
        draftWeightGrams.value,
    ),
  );

  const remainingStockCount = computed(() =>
    calculateRemainingStock(availableGramsForCurrent.value, computedWeight.value),
  );

  const isOutOfStock = computed(
    () =>
      quantity.value > remainingStockCount.value ||
      remainingStockCount.value <= 0,
  );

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
  }

  function removeDraftPack(id: string) {
    draftPacks.value = draftPacks.value.filter((p) => p.id !== id);
  }

  function openCheckoutModal() {
    if (!product.value || isOutOfStock.value) return;

    checkoutSession.value = {
      productId: product.value.id,
      items: allSelectedItems.value,
      selectedWeight: totalCombinedWeightGrams.value,
      selectedBlend: selectedBlend.value,
      selectedGrind: selectedGrind.value,
      quantity: totalPackagesCount.value,
      finalPrice: priceMetrics.value.finalPrice,
      basePrice: priceMetrics.value.basePrice,
      directDiscountAmount: priceMetrics.value.directDiscountAmount,
      conditionalDiscountAmount: priceMetrics.value.conditionalDiscountAmount,
      tehranDeliveryFee: product.value.tehranDeliveryFee ?? 100000,
      otherCitiesDeliveryFee: product.value.otherCitiesDeliveryFee ?? 200000,
      freeShippingMinWeightGrams:
        product.value.freeShippingMinWeightGrams ?? null,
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
