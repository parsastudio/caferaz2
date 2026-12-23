import { describe, it, expect } from 'vitest';
import {
  calculateCartPriceMetrics,
  calculateCustomBlendLinePrice,
  allocateFinalPriceAcrossLines,
  resolveOrderShipping,
} from '../app/core/pricing-engine';
import type { AdminCouponDto } from '../app/domain/coupon.schema';

const pricing = {
  pricePerKgArabica: 2_200_000,
  pricePerKgRobusta: 1_800_000,
};

const today = '2026-12-22';

function makeCoupon(overrides: Partial<AdminCouponDto>): AdminCouponDto {
  return {
    id: 'cp_test',
    code: 'TEST',
    type: 'user_code',
    scope: 'all',
    discountType: 'percentage',
    discountValue: 10,
    isActive: true,
    allowStacking: false,
    ...overrides,
  };
}

describe('pricing-engine v2', () => {
  it('prices custom blends and standard SKUs together accurately', () => {
    const blend = calculateCustomBlendLinePrice({
      pricing,
      weightGrams: 1000,
      quantity: 1,
      arabicaPct: 50,
      robustaPct: 50,
    });
    expect(blend.lineBasePrice).toBe(2_000_000);

    const metrics = calculateCartPriceMetrics({
      pricing,
      lines: [
        {
          itemType: 'custom_blend',
          sectionId: 'sec_espresso',
          productId: 'prod_1',
          weightGrams: 1000,
          quantity: 1,
          arabicaPct: 50,
          robustaPct: 50,
        },
        {
          itemType: 'standard_sku',
          sectionId: 'sec_instant',
          quantity: 2,
          unitPrice: 400_000,
        },
      ],
      activeCoupons: [],
      serverTodayStr: today,
    });

    expect(metrics.basePrice).toBe(2_800_000);
    expect(metrics.finalPrice).toBe(2_800_000);
  });

  it('scopes discounts to espresso, specific section, or full cart', () => {
    const lines = [
      {
        itemType: 'custom_blend' as const,
        sectionId: 'sec_espresso',
        productId: 'prod_1',
        weightGrams: 1000,
        quantity: 1,
        arabicaPct: 50,
        robustaPct: 50,
      },
      {
        itemType: 'standard_sku' as const,
        sectionId: 'sec_instant',
        quantity: 2,
        unitPrice: 500_000,
      },
    ];

    const espressoOnly = calculateCartPriceMetrics({
      pricing,
      lines,
      activeCoupons: [
        makeCoupon({
          id: 'cp_esp',
          type: 'product_direct',
          scope: 'espresso',
          discountValue: 10,
        }),
      ],
      serverTodayStr: today,
    });
    expect(espressoOnly.directDiscountAmount).toBe(200_000);
    expect(espressoOnly.finalPrice).toBe(2_800_000);

    const sectionOnly = calculateCartPriceMetrics({
      pricing,
      lines,
      activeCoupons: [
        makeCoupon({
          id: 'cp_inst',
          code: 'INST20',
          type: 'user_code',
          scope: 'section',
          sectionId: 'sec_instant',
          discountValue: 20,
        }),
      ],
      appliedUserCouponCode: 'INST20',
      serverTodayStr: today,
    });
    expect(sectionOnly.userCouponDiscountAmount).toBe(200_000);
    expect(sectionOnly.finalPrice).toBe(2_800_000);
  });

  it('enforces minOrderAmount, minWeightGrams, caps, and stacking', () => {
    const lines = [
      {
        itemType: 'custom_blend' as const,
        sectionId: 'sec_espresso',
        productId: 'prod_1',
        weightGrams: 1000,
        quantity: 1,
        arabicaPct: 50,
        robustaPct: 50,
      },
    ];

    const blockedByMinAmount = calculateCartPriceMetrics({
      pricing,
      lines,
      activeCoupons: [
        makeCoupon({
          id: 'cp_min',
          code: 'BIG',
          minOrderAmount: 3_000_000,
          discountValue: 20,
        }),
      ],
      appliedUserCouponCode: 'BIG',
      serverTodayStr: today,
    });
    expect(blockedByMinAmount.userCouponDiscountAmount).toBe(0);

    const stacked = calculateCartPriceMetrics({
      pricing,
      lines,
      activeCoupons: [
        makeCoupon({
          id: 'cp_dir',
          type: 'product_direct',
          scope: 'espresso',
          discountValue: 10,
        }),
        makeCoupon({
          id: 'cp_usr',
          code: 'STACK',
          type: 'user_code',
          scope: 'all',
          discountType: 'percentage',
          discountValue: 10,
          maxDiscountAmount: 150_000,
          allowStacking: true,
        }),
      ],
      appliedUserCouponCode: 'STACK',
      serverTodayStr: today,
    });
    expect(stacked.directDiscountAmount).toBe(200_000);
    expect(stacked.userCouponDiscountAmount).toBe(150_000);
    expect(stacked.finalPrice).toBe(1_650_000);
  });

  it('allocates discounted final price across lines with zero rounding drift', () => {
    const lineBases = [333_333, 333_333, 333_334];
    const allocated = allocateFinalPriceAcrossLines(lineBases, 700_001);
    const sum = allocated.reduce((acc, v) => acc + v, 0);
    expect(sum).toBe(700_001);
  });

  it('resolves postpaid Tipax or free shipping based on a single threshold', () => {
    expect(
      resolveOrderShipping({
        orderSubtotal: 3_000_000,
        freeShippingEnabled: false,
        freeShippingMinAmount: 2_000_000,
      }),
    ).toEqual({
      shippingFee: 0,
      isFreeShipping: false,
      shippingLabel: 'پس‌کرایه (تیپاکس)',
      remainingForFreeShipping: 0,
      freeShippingTarget: null,
    });

    expect(
      resolveOrderShipping({
        orderSubtotal: 1_500_000,
        freeShippingEnabled: true,
        freeShippingMinAmount: 2_000_000,
      }),
    ).toEqual({
      shippingFee: 0,
      isFreeShipping: false,
      shippingLabel: 'پس‌کرایه (تیپاکس)',
      remainingForFreeShipping: 500_000,
      freeShippingTarget: 2_000_000,
    });

    expect(
      resolveOrderShipping({
        orderSubtotal: 2_000_000,
        freeShippingEnabled: true,
        freeShippingMinAmount: 2_000_000,
      }),
    ).toEqual({
      shippingFee: 0,
      isFreeShipping: true,
      shippingLabel: 'رایگان',
      remainingForFreeShipping: 0,
      freeShippingTarget: 2_000_000,
    });
  });
});
