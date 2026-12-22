import type { PublicCouponDto } from '../domain/coupon.schema';

export function toPublicCouponDto(row: {
  id: string;
  type: string;
  scope?: 'all' | 'espresso' | 'section' | null;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  productId?: string | null;
  sectionId?: string | null;
  minWeightGrams?: number | null;
  minOrderAmount?: number | null;
  validFrom?: Date | string | null;
  validTo?: Date | string | null;
  maxDiscountAmount?: number | null;
  isActive: boolean;
  deletedAt?: Date | string | null;
}): PublicCouponDto | null {
  if (!row.isActive || row.deletedAt) return null;
  if (row.type !== 'product_direct' && row.type !== 'conditional') {
    return null;
  }

  return {
    id: row.id,
    type: row.type,
    scope: row.scope ?? (row.sectionId ? 'section' : row.productId ? 'espresso' : 'all'),
    discountType: row.discountType,
    discountValue: row.discountValue,
    productId: row.productId ?? undefined,
    sectionId: row.sectionId ?? undefined,
    minWeightGrams: row.minWeightGrams ?? undefined,
    minOrderAmount: row.minOrderAmount ?? undefined,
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
