import type { PublicCouponDto } from '../domain/coupon.schema';

export function toPublicCouponDto(row: {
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
}): PublicCouponDto | null {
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
