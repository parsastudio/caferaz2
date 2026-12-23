import {
  STATIC_BLENDS,
  type BlendProfile,
  type SiteBlendItem,
} from '../domain/content.schema';
import {
  DEFAULT_PRODUCT_PRICING,
  type ProductPricing,
} from '../domain/product.schema';
import type {
  AdminCouponDto,
  AdvancedPriceMetrics,
  CouponScope,
  EvaluableCoupon,
} from '../domain/coupon.schema';
import {
  FREE_SHIPPING_LABEL,
  POSTPAID_SHIPPING_LABEL,
} from '../domain/shipping.schema';
import { getTehranTodayString } from './jalali';
import { normalizeBlendPercentages } from './espresso-stock';

export interface PricedCartLineInput {
  itemType: 'custom_blend' | 'standard_sku';
  sectionId?: string | null;
  productId?: string | null;
  weightGrams?: number | null;
  quantity: number;
  arabicaPct?: number | null;
  robustaPct?: number | null;
  unitPrice?: number | null;
}

export function findBlendProfile(
  selectedBlend: string,
  blendsList?: SiteBlendItem[],
): BlendProfile | null {
  const list = blendsList && blendsList.length > 0 ? blendsList : STATIC_BLENDS;
  const found = list.find((b) => b.value === selectedBlend);
  return found?.profile ?? null;
}

export function getBlendProfile(
  selectedBlend: string,
  blendsList?: SiteBlendItem[],
): BlendProfile {
  return (
    findBlendProfile(selectedBlend, blendsList) ?? {
      robusta: 50,
      arabica: 50,
      caffeine: 60,
      body: 60,
      aroma: 65,
      label: 'بالانس متعادل',
    }
  );
}

export function calculateCustomBlendLinePrice(params: {
  pricing: ProductPricing | null;
  weightGrams: number;
  quantity: number;
  arabicaPct: number;
  robustaPct?: number;
}): { unitPrice: number; lineBasePrice: number } {
  const pricing = params.pricing ?? DEFAULT_PRODUCT_PRICING;
  const pct = normalizeBlendPercentages(params.arabicaPct, params.robustaPct);
  const pricePerKg =
    pricing.pricePerKgArabica * (pct.arabicaPct / 100) +
    pricing.pricePerKgRobusta * (pct.robustaPct / 100);
  const safeQty = Math.max(1, Math.floor(params.quantity));
  const safeWeight = Math.max(0, Math.floor(params.weightGrams));
  const lineBasePrice = Math.max(
    0,
    Math.round((pricePerKg * safeWeight * safeQty) / 1000),
  );
  const unitPrice = Math.max(0, Math.round(lineBasePrice / safeQty));

  return { unitPrice, lineBasePrice };
}

function isCouponDeleted(coupon: EvaluableCoupon): boolean {
  return 'deletedAt' in coupon && Boolean(coupon.deletedAt);
}

function toTehranDateKey(value: Date | string): string {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export function isCouponDateWithinRange(
  coupon: {
    validFrom?: Date | string | null;
    validTo?: Date | string | null;
  },
  targetDateStr: string,
): boolean {
  if (coupon.validFrom) {
    const fromKey = toTehranDateKey(coupon.validFrom);
    if (fromKey && targetDateStr < fromKey) return false;
  }

  if (coupon.validTo) {
    const toKey = toTehranDateKey(coupon.validTo);
    if (toKey && targetDateStr > toKey) return false;
  }

  return true;
}

export function calculateCouponDiscountValue(
  coupon: Pick<
    EvaluableCoupon,
    'discountType' | 'discountValue' | 'maxDiscountAmount'
  >,
  eligibleBase: number,
): number {
  if (eligibleBase <= 0) return 0;
  if (coupon.discountType === 'percentage') {
    const safePct = Math.min(100, Math.max(0, coupon.discountValue));
    const calculated = Math.round((eligibleBase * safePct) / 100);
    const capped = coupon.maxDiscountAmount
      ? Math.min(calculated, coupon.maxDiscountAmount)
      : calculated;
    return Math.min(capped, eligibleBase);
  }
  return Math.min(Math.max(0, coupon.discountValue), eligibleBase);
}

function resolveCouponScope(coupon: EvaluableCoupon): CouponScope {
  if (coupon.scope) return coupon.scope;
  if (coupon.sectionId) return 'section';
  if (coupon.productId) return 'espresso';
  return 'all';
}

export function calculateCartPriceMetrics(params: {
  pricing: ProductPricing | null;
  lines: ReadonlyArray<PricedCartLineInput>;
  activeCoupons: EvaluableCoupon[];
  appliedUserCouponCode?: string | null;
  serverTodayStr?: string;
}): AdvancedPriceMetrics {
  let totalBasePrice = 0;
  let totalEspressoBase = 0;
  let totalEspressoWeightGrams = 0;
  const espressoBaseByProduct = new Map<string, number>();
  const espressoWeightByProduct = new Map<string, number>();
  const baseBySection = new Map<string, number>();

  for (const line of params.lines) {
    const safeQty = Math.max(0, Math.floor(line.quantity));
    if (safeQty === 0) continue;

    let lineBase: number;
    if (line.itemType === 'custom_blend') {
      const weight = Math.max(0, Math.floor(line.weightGrams ?? 0));
      const { lineBasePrice } = calculateCustomBlendLinePrice({
        pricing: params.pricing,
        weightGrams: weight,
        quantity: safeQty,
        arabicaPct: line.arabicaPct ?? 50,
        robustaPct: line.robustaPct ?? undefined,
      });
      lineBase = lineBasePrice;
      const lineWeight = weight * safeQty;
      totalEspressoBase += lineBase;
      totalEspressoWeightGrams += lineWeight;

      if (line.productId) {
        espressoBaseByProduct.set(
          line.productId,
          (espressoBaseByProduct.get(line.productId) ?? 0) + lineBase,
        );
        espressoWeightByProduct.set(
          line.productId,
          (espressoWeightByProduct.get(line.productId) ?? 0) + lineWeight,
        );
      }
    } else {
      const unit = Math.max(0, Math.round(line.unitPrice ?? 0));
      lineBase = unit * safeQty;
    }

    totalBasePrice += lineBase;
    if (line.sectionId) {
      baseBySection.set(
        line.sectionId,
        (baseBySection.get(line.sectionId) ?? 0) + lineBase,
      );
    }
  }

  const targetDateStr = params.serverTodayStr ?? getTehranTodayString();

  const evaluateEligibleBase = (coupon: EvaluableCoupon): number => {
    if (!coupon.isActive || isCouponDeleted(coupon)) return 0;
    if (!isCouponDateWithinRange(coupon, targetDateStr)) return 0;

    const scope = resolveCouponScope(coupon);
    let eligibleBase = 0;
    let eligibleEspressoWeight = totalEspressoWeightGrams;

    if (scope === 'all') {
      eligibleBase = coupon.productId
        ? (espressoBaseByProduct.get(coupon.productId) ?? 0)
        : totalBasePrice;
      if (coupon.productId) {
        eligibleEspressoWeight =
          espressoWeightByProduct.get(coupon.productId) ?? 0;
      }
    } else if (scope === 'espresso') {
      eligibleBase = coupon.productId
        ? (espressoBaseByProduct.get(coupon.productId) ?? 0)
        : totalEspressoBase;
      eligibleEspressoWeight = coupon.productId
        ? (espressoWeightByProduct.get(coupon.productId) ?? 0)
        : totalEspressoWeightGrams;
    } else if (scope === 'section') {
      eligibleBase = coupon.sectionId
        ? (baseBySection.get(coupon.sectionId) ?? 0)
        : 0;
    }

    if (eligibleBase <= 0) return 0;

    if (
      coupon.minWeightGrams &&
      coupon.minWeightGrams > 0 &&
      eligibleEspressoWeight < coupon.minWeightGrams
    ) {
      return 0;
    }

    if (
      coupon.minOrderAmount &&
      coupon.minOrderAmount > 0 &&
      eligibleBase < coupon.minOrderAmount
    ) {
      return 0;
    }

    return eligibleBase;
  };

  const directDiscount = params.activeCoupons
    .filter((c) => c.type === 'product_direct')
    .reduce((max, c) => {
      const base = evaluateEligibleBase(c);
      if (base <= 0) return max;
      return Math.max(max, calculateCouponDiscountValue(c, base));
    }, 0);

  const conditionalDiscount = params.activeCoupons
    .filter((c) => c.type === 'conditional')
    .reduce((max, c) => {
      const base = evaluateEligibleBase(c);
      if (base <= 0) return max;
      return Math.max(max, calculateCouponDiscountValue(c, base));
    }, 0);

  let userCouponDiscount = 0;
  let allowsStacking = false;

  if (params.appliedUserCouponCode) {
    const searchCode = params.appliedUserCouponCode.trim().toUpperCase();
    const matchedCoupon = params.activeCoupons.find(
      (c): c is AdminCouponDto =>
        c.type === 'user_code' &&
        'code' in c &&
        c.code.toUpperCase() === searchCode &&
        evaluateEligibleBase(c) > 0,
    );

    if (matchedCoupon) {
      const eligibleBase = evaluateEligibleBase(matchedCoupon);
      userCouponDiscount = calculateCouponDiscountValue(
        matchedCoupon,
        eligibleBase,
      );
      allowsStacking = Boolean(matchedCoupon.allowStacking);
    }
  }

  let finalDirect = 0;
  let finalConditional = 0;
  let finalUser = 0;

  if (allowsStacking) {
    if (directDiscount >= conditionalDiscount) {
      finalDirect = directDiscount;
    } else {
      finalConditional = conditionalDiscount;
    }
    const remaining = Math.max(
      0,
      totalBasePrice - finalDirect - finalConditional,
    );
    finalUser = Math.min(userCouponDiscount, remaining);
  } else {
    const highestDiscount = Math.max(
      directDiscount,
      conditionalDiscount,
      userCouponDiscount,
    );

    if (highestDiscount === directDiscount && directDiscount > 0) {
      finalDirect = directDiscount;
    } else if (
      highestDiscount === conditionalDiscount &&
      conditionalDiscount > 0
    ) {
      finalConditional = conditionalDiscount;
    } else if (
      highestDiscount === userCouponDiscount &&
      userCouponDiscount > 0
    ) {
      finalUser = userCouponDiscount;
    }
  }

  const totalDiscount = Math.min(
    finalDirect + finalConditional + finalUser,
    totalBasePrice,
  );
  const finalPrice = Math.max(0, totalBasePrice - totalDiscount);

  return {
    basePrice: totalBasePrice,
    directDiscountAmount: finalDirect,
    conditionalDiscountAmount: finalConditional,
    userCouponDiscountAmount: finalUser,
    finalPrice,
  };
}

export function allocateFinalPriceAcrossLines(
  lineBasePrices: ReadonlyArray<number>,
  targetFinalPrice: number,
): number[] {
  const safeTarget = Math.max(0, Math.round(targetFinalPrice));
  const baseSum = lineBasePrices.reduce((sum, val) => sum + Math.max(0, val), 0);

  if (lineBasePrices.length === 0) return [];
  if (baseSum <= 0) {
    return lineBasePrices.map(() => 0);
  }

  let allocated = 0;
  return lineBasePrices.map((lineBase, idx) => {
    const isLast = idx === lineBasePrices.length - 1;
    const share = isLast
      ? Math.max(0, safeTarget - allocated)
      : Math.round((safeTarget * Math.max(0, lineBase)) / baseSum);
    allocated += share;
    return Math.max(0, share);
  });
}

export function resolveOrderShipping(params: {
  orderSubtotal: number;
  freeShippingEnabled: boolean;
  freeShippingMinAmount: number;
}): {
  shippingFee: number;
  isFreeShipping: boolean;
  shippingLabel: string;
  remainingForFreeShipping: number;
  freeShippingTarget: number | null;
} {
  const safeSubtotal = Math.max(0, Math.floor(params.orderSubtotal));
  const safeThreshold = Math.max(0, Math.floor(params.freeShippingMinAmount));
  const isActive = Boolean(params.freeShippingEnabled && safeThreshold > 0);

  if (!isActive) {
    return {
      shippingFee: 0,
      isFreeShipping: false,
      shippingLabel: POSTPAID_SHIPPING_LABEL,
      remainingForFreeShipping: 0,
      freeShippingTarget: null,
    };
  }

  const isFreeShipping = safeSubtotal >= safeThreshold;
  return {
    shippingFee: 0,
    isFreeShipping,
    shippingLabel: isFreeShipping
      ? FREE_SHIPPING_LABEL
      : POSTPAID_SHIPPING_LABEL,
    remainingForFreeShipping: isFreeShipping
      ? 0
      : Math.max(0, safeThreshold - safeSubtotal),
    freeShippingTarget: safeThreshold,
  };
}
