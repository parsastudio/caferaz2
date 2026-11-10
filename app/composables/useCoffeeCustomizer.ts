import { STATIC_BLENDS, STATIC_GRINDS } from '~/domain/content.schema';
import type { ProductDto } from '~/domain/product.schema';
import type { PublicCouponDto } from '~/domain/coupon.schema';
import type { CheckoutSessionData } from '~/domain/order.schema';
import {
  calculateAdvancedPriceMetrics,
  calculateRemainingStock,
  getBlendProfile,
} from '~/core/pricing-engine';
import { getRoastDateDisplayInfo } from '~/core/jalali';

export function useCoffeeCustomizer(
  product: Ref<ProductDto | null>,
  activeCoupons: Ref<PublicCouponDto[]>,
  serverTodayStr: Ref<string>,
) {
  const { siteContent } = useSiteData();

  const selectedWeight = useState<number>('caferaz_sel_weight', () => 250);
  const isCustomWeight = useState<boolean>('caferaz_sel_is_custom', () => false);
  const customWeightVal = useState<number>('caferaz_sel_custom_val', () => 250);
  const selectedBlend = useState<string>(
    'caferaz_sel_blend',
    () => STATIC_BLENDS[0]?.value ?? '۵۰٪ روبوستا / ۵۰٪ عربیکا',
  );
  const selectedGrind = useState<string>(
    'caferaz_sel_grind',
    () => STATIC_GRINDS[0]?.value ?? 'دانه کامل (آسیاب نشده)',
  );
  const quantity = useState<number>('caferaz_sel_qty', () => 1);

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
      ? Math.max(250, customWeightVal.value || 250)
      : selectedWeight.value,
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

    return calculateAdvancedPriceMetrics({
      productId: product.value.id,
      pricing: product.value.pricing,
      blendProfile: blendProfile.value,
      weightGrams: computedWeight.value,
      quantity: quantity.value,
      activeCoupons: activeCoupons.value,
      serverTodayStr: serverTodayStr.value,
    });
  });

  const remainingStockCount = computed(() =>
    calculateRemainingStock(product.value?.stockGrams, computedWeight.value),
  );

  const isOutOfStock = computed(
    () => quantity.value > remainingStockCount.value || remainingStockCount.value <= 0,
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
    if (customWeightVal.value < 250) {
      customWeightVal.value = 250;
    }
    quantity.value = 1;
  }

  function updateCustomWeight(val: number) {
    const clamped = Math.min(Math.max(0, val), 50000);
    customWeightVal.value = clamped;
  }

  function normalizeCustomWeightOnBlur() {
    if (customWeightVal.value < 250) {
      customWeightVal.value = 250;
    }
  }

  function openCheckoutModal() {
    if (!product.value || isOutOfStock.value) return;

    checkoutSession.value = {
      productId: product.value.id,
      selectedWeight: computedWeight.value,
      selectedBlend: selectedBlend.value,
      selectedGrind: selectedGrind.value,
      quantity: quantity.value,
      finalPrice: priceMetrics.value.finalPrice,
      basePrice: priceMetrics.value.basePrice,
      directDiscountAmount: priceMetrics.value.directDiscountAmount,
      conditionalDiscountAmount: priceMetrics.value.conditionalDiscountAmount,
      tehranDeliveryFee: product.value.tehranDeliveryFee ?? 70000,
      roastInfo: roastInfo.value
        ? {
            isFresh: true,
            daysAgo: roastInfo.value.daysAgo,
            formattedDate: roastInfo.value.formattedDate,
            freshnessLabel: roastInfo.value.freshnessLabel,
          }
        : null,
    };
    checkoutModalOpen.value = true;
  }

  function closeCheckoutModal() {
    checkoutModalOpen.value = false;
  }

  return {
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
    checkoutModalOpen,
    checkoutSession,
    selectPresetWeight,
    enableCustomWeight,
    updateCustomWeight,
    normalizeCustomWeightOnBlur,
    openCheckoutModal,
    closeCheckoutModal,
  };
}
