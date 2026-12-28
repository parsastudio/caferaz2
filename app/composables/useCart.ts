const CART_STORAGE_KEY = 'caferaz_cart_v1';

export interface DetailedCartLine {
  key: string;
  itemType: 'custom_blend' | 'standard_sku';
  sectionId: string | null;
  productId?: string;
  blendOptionId?: string;
  grindOptionId?: string;
  catalogItemId?: string;
  title: string;
  unitLabel: string;
  blend?: string;
  grind?: string;
  arabicaPct?: number;
  robustaPct?: number;
  weightGrams: number;
  quantity: number;
  maxQuantity: number;
  imageUrl: string | null;
  unitPrice: number;
  lineBasePrice: number;
}

export function useCart() {
  const {
    mainProduct,
    catalogItemsById,
    activeCoupons,
    storeSections,
    serverTodayStr,
    registerCatalogItems,
  } = useSiteData();
  const toast = useToast();

  const items = useState<CartItem[]>('caferaz_cart_items', () => []);
  const isHydrated = useState<boolean>('caferaz_cart_hydrated', () => false);
  const isDrawerOpen = useState<boolean>(
    'caferaz_cart_drawer_open',
    () => false,
  );

  function persistCart() {
    if (!import.meta.client) return;
    try {
      const payload: StoredCartState = { version: 1, items: items.value };
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }

  function hydrateFromStorage() {
    if (!import.meta.client || isHydrated.value) return;
    isHydrated.value = true;
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return;
      const parsed = StoredCartStateSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        items.value = parsed.data.items;
      }
    } catch {
      // ignore corrupted storage
    }
  }

  function buildCustomBlendKey(params: {
    productId: string;
    weightGrams: number;
    blend: string;
    grind?: string;
  }): string {
    return `blend:${params.productId}:${params.weightGrams}:${params.blend}:${params.grind || 'pending'}`;
  }

  function buildSkuKey(catalogItemId: string): string {
    return `sku:${catalogItemId}`;
  }

  const totalItemsCount = computed(() =>
    items.value.reduce((sum, item) => sum + item.quantity, 0),
  );

  const espressoBeanUsage = computed(() =>
    aggregateBeanRequirements(
      items.value
        .filter((i): i is CartCustomBlendItem => i.itemType === 'custom_blend')
        .map((i) => ({
          weightGrams: i.weightGrams,
          quantity: i.quantity,
          arabicaPct: i.arabicaPct,
          robustaPct: i.robustaPct,
        })),
    ),
  );

  const totalEspressoWeightGrams = computed(() =>
    items.value.reduce(
      (sum, item) =>
        item.itemType === 'custom_blend'
          ? sum + item.weightGrams * item.quantity
          : sum,
      0,
    ),
  );

  const espressoSectionCover = computed(
    () =>
      storeSections.value.find((s) => s.slug === 'espresso')?.coverImageUrl ??
      '/landing-page-main-pic.webp',
  );

  const detailedLines = computed<DetailedCartLine[]>(() => {
    const product = mainProduct.value;
    const pricing = product?.pricing ?? DEFAULT_PRODUCT_PRICING;

    return items.value.map((item) => {
      if (item.itemType === 'standard_sku') {
        const meta = catalogItemsById.value[item.catalogItemId];
        const unitPrice = meta?.price ?? 0;
        const maxQuantity = meta
          ? meta.trackStock
            ? Math.max(0, meta.stockCount)
            : 500
          : 500;
        return {
          key: item.key,
          itemType: 'standard_sku',
          sectionId: meta?.sectionId ?? item.sectionId,
          catalogItemId: item.catalogItemId,
          title: meta?.title ?? 'محصول بسته‌ای کافه راز',
          unitLabel: meta?.unitLabel ?? '',
          weightGrams: 0,
          quantity: item.quantity,
          maxQuantity,
          imageUrl: meta?.imageUrl ?? null,
          unitPrice,
          lineBasePrice: unitPrice * item.quantity,
        };
      }

      const { unitPrice, lineBasePrice } = calculateCustomBlendLinePrice({
        pricing,
        weightGrams: item.weightGrams,
        quantity: item.quantity,
        arabicaPct: item.arabicaPct,
        robustaPct: item.robustaPct,
      });

      const otherBeans = aggregateBeanRequirements(
        items.value
          .filter(
            (other): other is CartCustomBlendItem =>
              other.itemType === 'custom_blend' && other.key !== item.key,
          )
          .map((other) => ({
            weightGrams: other.weightGrams,
            quantity: other.quantity,
            arabicaPct: other.arabicaPct,
            robustaPct: other.robustaPct,
          })),
      );

      const maxQty = product
        ? calculateMaxPacksForBlend({
            stockArabicaGrams: Math.max(
              0,
              product.stockArabicaGrams - otherBeans.arabicaGrams,
            ),
            stockRobustaGrams: Math.max(
              0,
              product.stockRobustaGrams - otherBeans.robustaGrams,
            ),
            weightGrams: item.weightGrams,
            arabicaPct: item.arabicaPct,
            robustaPct: item.robustaPct,
          })
        : 500;

      return {
        key: item.key,
        itemType: 'custom_blend',
        sectionId: item.sectionId ?? product?.sectionId ?? null,
        productId: item.productId,
        blendOptionId: item.blendOptionId,
        grindOptionId: item.grindOptionId,
        title: product?.name ?? 'قهوه اسپرسو فله',
        unitLabel: `${formatPersianNumber(item.weightGrams)} گرم`,
        blend: item.blend,
        grind: item.grind,
        arabicaPct: item.arabicaPct,
        robustaPct: item.robustaPct,
        weightGrams: item.weightGrams,
        quantity: item.quantity,
        maxQuantity: Math.max(item.quantity, maxQty),
        imageUrl: espressoSectionCover.value,
        unitPrice,
        lineBasePrice,
      };
    });
  });

  const priceMetrics = computed(() =>
    calculateCartPriceMetrics({
      pricing: mainProduct.value?.pricing ?? null,
      lines: detailedLines.value.map((line) => ({
        itemType: line.itemType,
        sectionId: line.sectionId,
        productId: line.productId,
        weightGrams: line.weightGrams,
        quantity: line.quantity,
        arabicaPct: line.arabicaPct,
        robustaPct: line.robustaPct,
        unitPrice: line.unitPrice,
      })),
      activeCoupons: activeCoupons.value,
      serverTodayStr: serverTodayStr.value,
    }),
  );

  function addCustomBlend(params: {
    sectionId?: string | null;
    productId: string;
    blendOptionId?: string;
    grindOptionId?: string;
    weightGrams: number;
    quantity: number;
    blend: string;
    grind?: string;
    arabicaPct: number;
    robustaPct: number;
  }) {
    const cleanGrind = params.grind?.trim() || '';
    const key = buildCustomBlendKey({ ...params, grind: cleanGrind });
    const existing = items.value.find((i) => i.key === key);
    if (existing && existing.itemType === 'custom_blend') {
      items.value = items.value.map((i) =>
        i.key === key
          ? { ...i, quantity: Math.min(500, i.quantity + params.quantity) }
          : i,
      );
    } else {
      items.value = [
        ...items.value,
        {
          key,
          itemType: 'custom_blend',
          sectionId: params.sectionId ?? null,
          productId: params.productId,
          blendOptionId: params.blendOptionId,
          grindOptionId: params.grindOptionId,
          weightGrams: params.weightGrams,
          quantity: params.quantity,
          blend: params.blend,
          grind: cleanGrind,
          arabicaPct: params.arabicaPct,
          robustaPct: params.robustaPct,
        },
      ];
    }
    persistCart();
    toast.success('قهوه اسپرسو به سبد خرید اضافه شد.');
  }

  function updateCustomBlendGrind(
    key: string,
    grind: string,
    grindOptionId?: string,
  ) {
    items.value = items.value.map((i) => {
      if (i.key !== key || i.itemType !== 'custom_blend') return i;
      return {
        ...i,
        grind,
        grindOptionId,
      };
    });
    persistCart();
  }

  function applyGrindToAllCustomBlends(grind: string, grindOptionId?: string) {
    items.value = items.value.map((i) => {
      if (i.itemType !== 'custom_blend') return i;
      return {
        ...i,
        grind,
        grindOptionId,
      };
    });
    persistCart();
  }

  function addStandardSku(item: CatalogItemDto, quantityToAdd = 1) {
    registerCatalogItems([item]);
    const key = buildSkuKey(item.id);
    const existing = items.value.find((i) => i.key === key);
    const currentQty = existing?.quantity ?? 0;
    const nextQty = currentQty + quantityToAdd;

    if (item.trackStock && nextQty > item.stockCount) {
      toast.error(`موجودی «${item.title}» کافی نیست.`);
      return;
    }

    if (existing) {
      items.value = items.value.map((i) =>
        i.key === key ? { ...i, quantity: nextQty } : i,
      );
    } else {
      items.value = [
        ...items.value,
        {
          key,
          itemType: 'standard_sku',
          sectionId: item.sectionId,
          catalogItemId: item.id,
          quantity: nextQty,
        },
      ];
    }
    persistCart();
    toast.success(`«${item.title}» به سبد خرید اضافه شد.`);
  }

  function updateItemQuantity(key: string, nextQty: number) {
    if (nextQty <= 0) {
      removeItem(key);
      return;
    }
    const line = detailedLines.value.find((l) => l.key === key);
    const maxAllowed = line ? line.maxQuantity : 500;
    if (nextQty > maxAllowed) {
      toast.error('موجودی انبار برای افزایش بیشتر تعداد کافی نیست.');
      return;
    }
    items.value = items.value.map((i) =>
      i.key === key ? { ...i, quantity: Math.min(500, nextQty) } : i,
    );
    persistCart();
  }

  function removeItem(key: string) {
    items.value = items.value.filter((i) => i.key !== key);
    persistCart();
  }

  function clearCart() {
    items.value = [];
    persistCart();
  }

  function getSkuQuantityInCart(catalogItemId: string): number {
    const key = buildSkuKey(catalogItemId);
    return items.value.find((i) => i.key === key)?.quantity ?? 0;
  }

  function toApiCartItems(): CartOrderLineInput[] {
    return items.value.map((item) =>
      item.itemType === 'standard_sku'
        ? {
            itemType: 'standard_sku' as const,
            catalogItemId: item.catalogItemId,
            quantity: item.quantity,
          }
        : {
            itemType: 'custom_blend' as const,
            productId: item.productId,
            blendOptionId: item.blendOptionId,
            grindOptionId: item.grindOptionId,
            weightGrams: item.weightGrams,
            quantity: item.quantity,
            blend: item.blend,
            grind: item.grind?.trim() || undefined,
          },
      );
    }
  function openDrawer() {
    isDrawerOpen.value = true;
  }

  function closeDrawer() {
    isDrawerOpen.value = false;
  }

  function toggleDrawer() {
    isDrawerOpen.value = !isDrawerOpen.value;
  }

  return {
    items,
    isDrawerOpen,
    totalItemsCount,
    espressoBeanUsage,
    totalEspressoWeightGrams,
    detailedLines,
    priceMetrics,
    hydrateFromStorage,
    addCustomBlend,
    addStandardSku,
    updateItemQuantity,
    updateCustomBlendGrind,
    applyGrindToAllCustomBlends,
    removeItem,
    clearCart,
    getSkuQuantityInCart,
    toApiCartItems,
    openDrawer,
    closeDrawer,
    toggleDrawer,
  };
}
