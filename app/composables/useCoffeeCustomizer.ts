export function useCoffeeCustomizer(
  product: Ref<ProductDto | null>,
  espressoConfig: Ref<EspressoConfigDto | null>,
  activeCoupons: Ref<PublicCouponDto[]>,
  serverTodayStr: Ref<string>,
) {
  const { siteContent } = useSiteData();
  const { espressoBeanUsage, addCustomBlend, openDrawer } = useCart();

  const availableWeights = computed<EspressoWeightOptionDto[]>(() => {
    const dbWeights = espressoConfig.value?.weights ?? [];
    if (dbWeights.length > 0) return dbWeights;
    return [
      { id: 'fb_500', productId: '', weightGrams: 500, label: 'نیم کیلو (۵۰۰ گرم)', isActive: true, sortOrder: 0 },
      { id: 'fb_1000', productId: '', weightGrams: 1000, label: '۱ کیلوگرم', isActive: true, sortOrder: 1 },
      { id: 'fb_2000', productId: '', weightGrams: 2000, label: '۲ کیلوگرم', isActive: true, sortOrder: 2 },
      { id: 'fb_5000', productId: '', weightGrams: 5000, label: '۵ کیلوگرم', isActive: true, sortOrder: 3 },
    ];
  });

  const availableBlends = computed<EspressoBlendOptionDto[]>(() => {
    const dbBlends = espressoConfig.value?.blends ?? [];
    if (dbBlends.length > 0) return dbBlends;
    return siteContent.value.product.blends.map((b, idx) => ({
      id: `fb_b_${idx}`,
      productId: '',
      title: b.value,
      description: b.desc,
      imageUrl: null,
      arabicaPct: Math.round(b.profile.arabica),
      robustaPct: 100 - Math.round(b.profile.arabica),
      caffeine: Math.round(b.profile.caffeine),
      body: Math.round(b.profile.body),
      aroma: Math.round(b.profile.aroma),
      tasteNote: b.profile.label,
      isActive: true,
      sortOrder: idx,
    }));
  });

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

  const allowCustomWeight = computed(
    () =>
      espressoConfig.value?.allowCustomWeight ??
      product.value?.allowCustomWeight ??
      true,
  );
  const minCustomWeightGrams = computed(
    () =>
      espressoConfig.value?.minCustomWeightGrams ??
      product.value?.minCustomWeightGrams ??
      DEFAULT_MIN_CUSTOM_WEIGHT_GRAMS,
  );
  const maxCustomWeightGrams = computed(
    () =>
      espressoConfig.value?.maxCustomWeightGrams ??
      product.value?.maxCustomWeightGrams ??
      DEFAULT_MAX_CUSTOM_WEIGHT_GRAMS,
  );

  const selectedWeight = useState<number>('caferaz_sel_weight', () => 500);
  const isCustomWeight = useState<boolean>('caferaz_sel_is_custom', () => false);
  const customWeightVal = useState<number>('caferaz_sel_custom_val', () => 500);
  const selectedBlend = useState<string>(
    'caferaz_sel_blend',
    () => availableBlends.value[0]?.title ?? '۵۰٪ روبوستا / ۵۰٪ عربیکا',
  );
  const selectedGrind = useState<string>(
    'caferaz_sel_grind',
    () => availableGrinds.value[0]?.title ?? 'دانه کامل (آسیاب نشده)',
  );
  const quantity = useState<number>('caferaz_sel_qty', () => 1);

  watch(
    [availableWeights, availableBlends, availableGrinds],
    ([weights, blends, grinds]) => {
      if (
        !isCustomWeight.value &&
        weights.length > 0 &&
        !weights.some((w) => w.weightGrams === selectedWeight.value)
      ) {
        selectedWeight.value = weights[0]!.weightGrams;
      }
      if (!allowCustomWeight.value && isCustomWeight.value) {
        isCustomWeight.value = false;
        selectedWeight.value = weights[0]?.weightGrams ?? 500;
      }
      if (
        blends.length > 0 &&
        !blends.some((b) => b.title === selectedBlend.value)
      ) {
        selectedBlend.value = blends[0]!.title;
      }
      if (
        grinds.length > 0 &&
        !grinds.some((g) => g.title === selectedGrind.value)
      ) {
        selectedGrind.value = grinds[0]!.title;
      }
    },
    { immediate: true },
  );

  const activeBlendOption = computed<EspressoBlendOptionDto | null>(
    () =>
      availableBlends.value.find((b) => b.title === selectedBlend.value) ??
      availableBlends.value[0] ??
      null,
  );

  const activeGrindOption = computed<EspressoGrindOptionDto | null>(
    () =>
      availableGrinds.value.find((g) => g.title === selectedGrind.value) ??
      availableGrinds.value[0] ??
      null,
  );

  const blendProfile = computed<BlendProfile>(() => {
    const opt = activeBlendOption.value;
    if (!opt) {
      return {
        robusta: 50,
        arabica: 50,
        caffeine: 60,
        body: 60,
        aroma: 65,
        label: 'بالانس متعادل',
      };
    }
    return {
      robusta: opt.robustaPct,
      arabica: opt.arabicaPct,
      caffeine: opt.caffeine,
      body: opt.body,
      aroma: opt.aroma,
      label: opt.tasteNote || opt.title,
    };
  });

  const computedWeight = computed(() =>
    isCustomWeight.value
      ? Math.min(
          maxCustomWeightGrams.value,
          Math.max(minCustomWeightGrams.value, customWeightVal.value || minCustomWeightGrams.value),
        )
      : Math.max(100, selectedWeight.value),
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
      lines: [
        {
          itemType: 'custom_blend',
          sectionId: product.value.sectionId ?? null,
          productId: product.value.id,
          weightGrams: computedWeight.value,
          quantity: quantity.value,
          arabicaPct: blendProfile.value.arabica,
          robustaPct: blendProfile.value.robusta,
        },
      ],
      activeCoupons: activeCoupons.value,
      serverTodayStr: serverTodayStr.value,
    });
  });

  const availableArabicaForSelection = computed(() =>
    Math.max(
      0,
      (product.value?.stockArabicaGrams ?? DEFAULT_STOCK_ARABICA_GRAMS) -
        espressoBeanUsage.value.arabicaGrams,
    ),
  );

  const availableRobustaForSelection = computed(() =>
    Math.max(
      0,
      (product.value?.stockRobustaGrams ?? DEFAULT_STOCK_ROBUSTA_GRAMS) -
        espressoBeanUsage.value.robustaGrams,
    ),
  );

  const remainingStockCount = computed(() =>
    calculateMaxPacksForBlend({
      stockArabicaGrams: availableArabicaForSelection.value,
      stockRobustaGrams: availableRobustaForSelection.value,
      weightGrams: computedWeight.value,
      arabicaPct: blendProfile.value.arabica,
      robustaPct: blendProfile.value.robusta,
    }),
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
    if (!allowCustomWeight.value) return;
    isCustomWeight.value = true;
    if (customWeightVal.value < minCustomWeightGrams.value) {
      customWeightVal.value = minCustomWeightGrams.value;
    }
    quantity.value = 1;
  }

  function updateCustomWeight(val: number) {
    customWeightVal.value = Math.min(Math.max(0, val), maxCustomWeightGrams.value);
  }

  function normalizeCustomWeightOnBlur() {
    if (customWeightVal.value < minCustomWeightGrams.value) {
      customWeightVal.value = minCustomWeightGrams.value;
    }
  }

  function calculateBlendPriceForWeight(
    blendOpt: EspressoBlendOptionDto,
    weightGrams: number,
  ) {
    if (!product.value) {
      return { basePrice: 0, finalPrice: 0 };
    }
    const res = calculateCartPriceMetrics({
      pricing: product.value.pricing,
      lines: [
        {
          itemType: 'custom_blend',
          sectionId: product.value.sectionId ?? null,
          productId: product.value.id,
          weightGrams,
          quantity: 1,
          arabicaPct: blendOpt.arabicaPct,
          robustaPct: blendOpt.robustaPct,
        },
      ],
      activeCoupons: activeCoupons.value,
      serverTodayStr: serverTodayStr.value,
    });
    return {
      basePrice: res.basePrice,
      finalPrice: res.finalPrice,
    };
  }

  function isBlendWeightOutOfStock(
    blendOpt: EspressoBlendOptionDto,
    weightGrams: number,
  ): boolean {
    const maxPacks = calculateMaxPacksForBlend({
      stockArabicaGrams: availableArabicaForSelection.value,
      stockRobustaGrams: availableRobustaForSelection.value,
      weightGrams,
      arabicaPct: blendOpt.arabicaPct,
      robustaPct: blendOpt.robustaPct,
    });
    return maxPacks <= 0;
  }

  function addBlendVariantToCart(
    blendOpt: EspressoBlendOptionDto,
    weightGrams: number,
    qty = 1,
  ) {
    if (!product.value) return;
    if (isBlendWeightOutOfStock(blendOpt, weightGrams)) return;

    addCustomBlend({
      sectionId: product.value.sectionId ?? null,
      productId: product.value.id,
      blendOptionId: !blendOpt.id.startsWith('fb_') ? blendOpt.id : undefined,
      weightGrams,
      quantity: qty,
      blend: blendOpt.title,
      grind: '',
      arabicaPct: Math.round(blendOpt.arabicaPct),
      robustaPct: 100 - Math.round(blendOpt.arabicaPct),
    });

    openDrawer();
  }

  function addSelectionToCart() {
    if (!product.value || isOutOfStock.value) return;
    const blendOpt = activeBlendOption.value;

    addCustomBlend({
      sectionId: product.value.sectionId ?? null,
      productId: product.value.id,
      blendOptionId:
        blendOpt && !blendOpt.id.startsWith('fb_') ? blendOpt.id : undefined,
      weightGrams: computedWeight.value,
      quantity: quantity.value,
      blend: blendOpt?.title ?? selectedBlend.value,
      grind: '',
      arabicaPct: Math.round(blendProfile.value.arabica),
      robustaPct: 100 - Math.round(blendProfile.value.arabica),
    });

    quantity.value = 1;
    openDrawer();
  }

  return {
    availableWeights,
    availableBlends,
    availableGrinds,
    allowCustomWeight,
    minCustomWeightGrams,
    maxCustomWeightGrams,
    selectedWeight,
    isCustomWeight,
    customWeightVal,
    selectedBlend,
    selectedGrind,
    quantity,
    blendProfile,
    computedWeight,
    priceMetrics,
    remainingStockCount,
    isOutOfStock,
    roastInfo,
    selectPresetWeight,
    enableCustomWeight,
    updateCustomWeight,
    normalizeCustomWeightOnBlur,
    calculateBlendPriceForWeight,
    isBlendWeightOutOfStock,
    addBlendVariantToCart,
    addSelectionToCart,
  };
}
