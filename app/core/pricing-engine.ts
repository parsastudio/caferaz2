import {
  STATIC_BLENDS,
  type BlendProfile,
  type SiteBlendItem,
} from '../domain/content.schema';
import {
  DEFAULT_PRODUCT_PRICING,
  DEFAULT_STOCK_GRAMS,
  type ProductPricing,
} from '../domain/product.schema';
import type {
  AdminCouponDto,
  AdvancedPriceMetrics,
  EvaluableCoupon,
  PublicCouponDto,
} from '../domain/coupon.schema';
import type { DeliveryDestination } from '../domain/order.schema';
import { getTehranTodayString } from './jalali';

export function getBlendProfile(
  selectedBlend: string,
  blendsList?: SiteBlendItem[],
): BlendProfile {
  const list = blendsList && blendsList.length > 0 ? blendsList : STATIC_BLENDS;
  const found = list.find((b) => b.value === selectedBlend);
  if (found?.profile) {
    return found.profile;
  }

  return {
    robusta: 50,
    arabica: 50,
    caffeine: 60,
    body: 60,
    aroma: 65,
    label: 'بالانس متعادل',
  };
}

export function calculateRemainingStock(
  stockGrams: number | undefined,
  weightGrams: number,
): number {
  const safeWeight = Math.max(1, weightGrams);
  const stock = stockGrams !== undefined ? stockGrams : DEFAULT_STOCK_GRAMS;
  return Math.floor(stock / safeWeight);
}

function isCouponDeleted(coupon: EvaluableCoupon): boolean {
  return 'deletedAt' in coupon && Boolean(coupon.deletedAt);
}

export function toPublicCouponDto(
  row: {
    id: string;
    type: string;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    productId?: string | null;
    minWeightGrams?: number | null;
    validFrom?: Date | string | null;
    validTo?: Date | string | null;
    maxDiscountAmount?: number | null;
    isActive: boolean;
    deletedAt?: Date | string | null;
  },
): PublicCouponDto | null {
  if (!row.isActive || row.deletedAt) return null;
  if (row.type !== 'product_direct' && row.type !== 'conditional') {
    return null;
  }

  return {
    id: row.id,
    type: row.type,
    discountType: row.discountType,
    discountValue: row.discountValue,
    productId: row.productId ?? undefined,
    minWeightGrams: row.minWeightGrams ?? undefined,
    validFrom:
      row.validFrom instanceof Date
        ? row.validFrom.toISOString()
        : (row.validFrom ?? undefined),
    validTo:
      row.validTo instanceof Date
        ? row.validTo.toISOString()
        : (row.validTo ?? undefined),
    maxDiscountAmount: row.maxDiscountAmount ?? undefined,
    isActive: row.isActive,
  };
}

export function isCouponDateWithinRange(
  coupon: Pick<EvaluableCoupon, 'validFrom' | 'validTo'>,
  targetDateStr: string,
): boolean {
  const targetDate = new Date(`${targetDateStr}T12:00:00.000Z`).getTime();

  if (coupon.validFrom) {
    const fromDate = new Date(coupon.validFrom);
    fromDate.setUTCHours(0, 0, 0, 0);
    if (targetDate < fromDate.getTime()) return false;
  }

  if (coupon.validTo) {
    const toDate = new Date(coupon.validTo);
    toDate.setUTCHours(23, 59, 59, 999);
    if (targetDate > toDate.getTime()) return false;
  }

  return true;
}

export function calculateCouponDiscountValue(
  coupon: Pick<EvaluableCoupon, 'discountType' | 'discountValue' | 'maxDiscountAmount'>,
  basePrice: number,
): number {
  if (coupon.discountType === 'percentage') {
    const calculated = Math.round((basePrice * coupon.discountValue) / 100);
    return coupon.maxDiscountAmount
      ? Math.min(calculated, coupon.maxDiscountAmount)
      : calculated;
  }
  return coupon.discountValue;
}

export function calculateAdvancedPriceMetrics(params: {
  productId: string;
  pricing: ProductPricing | null;
  blendProfile: BlendProfile;
  weightGrams: number;
  quantity: number;
  activeCoupons: EvaluableCoupon[];
  appliedUserCouponCode?: string | null;
  userPhone?: string | null;
  serverTodayStr?: string;
}): AdvancedPriceMetrics {
  const pricing = params.pricing ?? DEFAULT_PRODUCT_PRICING;

  const arabicaRatio = params.blendProfile.arabica / 100;
  const robustaRatio = params.blendProfile.robusta / 100;
  const pricePerKg =
    pricing.pricePerKgArabica * arabicaRatio +
    pricing.pricePerKgRobusta * robustaRatio;

  const basePrice = Math.round(
    (pricePerKg * params.weightGrams * params.quantity) / 1000,
  );
  const targetDateStr = params.serverTodayStr ?? getTehranTodayString();
  const totalWeightGrams = params.weightGrams * params.quantity;

  const directDiscount = params.activeCoupons
    .filter(
      (c) =>
        c.isActive &&
        !isCouponDeleted(c) &&
        c.type === 'product_direct' &&
        (!c.productId || c.productId === params.productId) &&
        isCouponDateWithinRange(c, targetDateStr),
    )
    .reduce(
      (max, c) => Math.max(max, calculateCouponDiscountValue(c, basePrice)),
      0,
    );

  const conditionalDiscount = params.activeCoupons
    .filter(
      (c) =>
        c.isActive &&
        !isCouponDeleted(c) &&
        c.type === 'conditional' &&
        (!c.productId || c.productId === params.productId) &&
        (!c.minWeightGrams || totalWeightGrams >= c.minWeightGrams) &&
        isCouponDateWithinRange(c, targetDateStr),
    )
    .reduce(
      (max, c) => Math.max(max, calculateCouponDiscountValue(c, basePrice)),
      0,
    );

  let userCouponDiscount = 0;
  let allowsStacking = false;

  if (params.appliedUserCouponCode) {
    const searchCode = params.appliedUserCouponCode.trim().toUpperCase();
    const matchedCoupon = params.activeCoupons.find(
      (c): c is AdminCouponDto =>
        c.isActive &&
        !isCouponDeleted(c) &&
        c.type === 'user_code' &&
        'code' in c &&
        c.code.toUpperCase() === searchCode &&
        (!c.productId || c.productId === params.productId) &&
        isCouponDateWithinRange(c, targetDateStr),
    );

    if (matchedCoupon) {
      userCouponDiscount = calculateCouponDiscountValue(
        matchedCoupon,
        basePrice,
      );
      allowsStacking = Boolean(matchedCoupon.allowStacking);
    }
  }

  let finalDirect = 0;
  let finalConditional = 0;
  let finalUser = 0;

  if (allowsStacking) {
    finalUser = userCouponDiscount;
    if (directDiscount >= conditionalDiscount) {
      finalDirect = directDiscount;
    } else {
      finalConditional = conditionalDiscount;
    }
  } else {
    const highestDiscount = Math.max(
      directDiscount,
      conditionalDiscount,
      userCouponDiscount,
    );

    if (highestDiscount === userCouponDiscount && userCouponDiscount > 0) {
      finalUser = userCouponDiscount;
    } else if (highestDiscount === directDiscount && directDiscount > 0) {
      finalDirect = directDiscount;
    } else if (
      highestDiscount === conditionalDiscount &&
      conditionalDiscount > 0
    ) {
      finalConditional = conditionalDiscount;
    }
  }

  const totalDiscount = Math.min(
    finalDirect + finalConditional + finalUser,
    basePrice,
  );
  const finalPrice = Math.max(0, basePrice - totalDiscount);

  return {
    basePrice,
    directDiscountAmount: finalDirect,
    conditionalDiscountAmount: finalConditional,
    userCouponDiscountAmount: finalUser,
    finalPrice,
  };
}

export function calculateMultiItemPriceMetrics(params: {
  productId: string;
  pricing: ProductPricing | null;
  items: ReadonlyArray<{
    weightGrams: number;
    quantity: number;
    blend: string;
  }>;
  blendsList?: SiteBlendItem[];
  activeCoupons: EvaluableCoupon[];
  appliedUserCouponCode?: string | null;
  userPhone?: string | null;
  serverTodayStr?: string;
}): AdvancedPriceMetrics {
  const pricing = params.pricing ?? DEFAULT_PRODUCT_PRICING;

  let totalWeightGrams = 0;
  let basePrice = 0;

  for (const item of params.items) {
    const profile = getBlendProfile(item.blend, params.blendsList);
    const arabicaRatio = profile.arabica / 100;
    const robustaRatio = profile.robusta / 100;
    const pricePerKg =
      pricing.pricePerKgArabica * arabicaRatio +
      pricing.pricePerKgRobusta * robustaRatio;

    const itemWeight = item.weightGrams * item.quantity;
    totalWeightGrams += itemWeight;
    basePrice += Math.round((pricePerKg * itemWeight) / 1000);
  }

  const targetDateStr = params.serverTodayStr ?? getTehranTodayString();

  const directDiscount = params.activeCoupons
    .filter(
      (c) =>
        c.isActive &&
        !isCouponDeleted(c) &&
        c.type === 'product_direct' &&
        (!c.productId || c.productId === params.productId) &&
        isCouponDateWithinRange(c, targetDateStr),
    )
    .reduce(
      (max, c) => Math.max(max, calculateCouponDiscountValue(c, basePrice)),
      0,
    );

  const conditionalDiscount = params.activeCoupons
    .filter(
      (c) =>
        c.isActive &&
        !isCouponDeleted(c) &&
        c.type === 'conditional' &&
        (!c.productId || c.productId === params.productId) &&
        (!c.minWeightGrams || totalWeightGrams >= c.minWeightGrams) &&
        isCouponDateWithinRange(c, targetDateStr),
    )
    .reduce(
      (max, c) => Math.max(max, calculateCouponDiscountValue(c, basePrice)),
      0,
    );

  let userCouponDiscount = 0;
  let allowsStacking = false;

  if (params.appliedUserCouponCode) {
    const searchCode = params.appliedUserCouponCode.trim().toUpperCase();
    const matchedCoupon = params.activeCoupons.find(
      (c): c is AdminCouponDto =>
        c.isActive &&
        !isCouponDeleted(c) &&
        c.type === 'user_code' &&
        'code' in c &&
        c.code.toUpperCase() === searchCode &&
        (!c.productId || c.productId === params.productId) &&
        isCouponDateWithinRange(c, targetDateStr),
    );

    if (matchedCoupon) {
      userCouponDiscount = calculateCouponDiscountValue(
        matchedCoupon,
        basePrice,
      );
      allowsStacking = Boolean(matchedCoupon.allowStacking);
    }
  }

  let finalDirect = 0;
  let finalConditional = 0;
  let finalUser = 0;

  if (allowsStacking) {
    finalUser = userCouponDiscount;
    if (directDiscount >= conditionalDiscount) {
      finalDirect = directDiscount;
    } else {
      finalConditional = conditionalDiscount;
    }
  } else {
    const highestDiscount = Math.max(
      directDiscount,
      conditionalDiscount,
      userCouponDiscount,
    );

    if (highestDiscount === userCouponDiscount && userCouponDiscount > 0) {
      finalUser = userCouponDiscount;
    } else if (highestDiscount === directDiscount && directDiscount > 0) {
      finalDirect = directDiscount;
    } else if (
      highestDiscount === conditionalDiscount &&
      conditionalDiscount > 0
    ) {
      finalConditional = conditionalDiscount;
    }
  }

  const totalDiscount = Math.min(
    finalDirect + finalConditional + finalUser,
    basePrice,
  );
  const finalPrice = Math.max(0, basePrice - totalDiscount);

  return {
    basePrice,
    directDiscountAmount: finalDirect,
    conditionalDiscountAmount: finalConditional,
    userCouponDiscountAmount: finalUser,
    finalPrice,
  };
}

export function calculateOrderShippingFee(params: {
  destination: DeliveryDestination;
  totalWeightGrams: number;
  tehranDeliveryFee: number;
  otherCitiesDeliveryFee: number;
  freeShippingMinWeightGrams?: number | null;
}): { shippingFee: number; isFreeByWeight: boolean } {
  if (
    params.freeShippingMinWeightGrams &&
    params.freeShippingMinWeightGrams > 0 &&
    params.totalWeightGrams >= params.freeShippingMinWeightGrams
  ) {
    return { shippingFee: 0, isFreeByWeight: true };
  }

  const fee =
    params.destination === 'other'
      ? params.otherCitiesDeliveryFee
      : params.tehranDeliveryFee;

  return {
    shippingFee: Math.max(0, fee),
    isFreeByWeight: false,
  };
}
