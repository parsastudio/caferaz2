import type {
  products,
  pricing,
  coupons,
  orders,
  orderItems,
  users,
} from '../db/schema';
import type { ProductDto } from '~/domain/product.schema';
import type { AdminCouponDto, PublicCouponDto } from '~/domain/coupon.schema';
import type {
  OrderDto,
  DeliveryDestination,
  TehranZone,
  PaymentMethod,
} from '~/domain/order.schema';
import type { UserDto } from '~/domain/auth.schema';
import { formatPersianNumber } from '~/core/normalizers';

type DbProductRow = typeof products.$inferSelect;
type DbPricingRow = typeof pricing.$inferSelect;
type DbCouponRow = typeof coupons.$inferSelect;
type DbOrderRow = typeof orders.$inferSelect;
type DbOrderItemRow = typeof orderItems.$inferSelect;
type DbUserRow = typeof users.$inferSelect;

export function toProductDto(
  product: DbProductRow,
  pricingRow: DbPricingRow | null | undefined,
  tehranDeliveryFee = 70000,
  lastRoastDate: string | null = null,
): ProductDto {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    stockGrams: product.stockGrams,
    tehranDeliveryFee,
    lastRoastDate,
    pricing: pricingRow
      ? {
          pricePerKgArabica: pricingRow.pricePerKgArabica,
          pricePerKgRobusta: pricingRow.pricePerKgRobusta,
        }
      : null,
  };
}

/**
 * فیلتر کردن کوپن برای کلاینت عمومی:
 * ۱. کوپن‌های دستی (user_code) یا حذف‌شده یا غیرفعال مطلقاً رد می‌شوند.
 * ۲. فیلد حساس code حذف می‌شود تا در مرورگر لو نرود (اصل قرمز ۲).
 */
export function toPublicCouponDto(row: DbCouponRow): PublicCouponDto | null {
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
    validFrom: row.validFrom ? row.validFrom.toISOString() : undefined,
    validTo: row.validTo ? row.validTo.toISOString() : undefined,
    maxDiscountAmount: row.maxDiscountAmount ?? undefined,
    isActive: row.isActive,
  };
}

export function toAdminCouponDto(row: DbCouponRow): AdminCouponDto {
  return {
    id: row.id,
    code: row.code,
    type: row.type,
    discountType: row.discountType,
    discountValue: row.discountValue,
    productId: row.productId ?? undefined,
    minWeightGrams: row.minWeightGrams ?? undefined,
    validFrom: row.validFrom ? row.validFrom.toISOString() : undefined,
    validTo: row.validTo ? row.validTo.toISOString() : undefined,
    maxDiscountAmount: row.maxDiscountAmount ?? undefined,
    isActive: row.isActive,
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
    allowStacking: row.allowStacking,
  };
}

export function toUserDto(row: DbUserRow): UserDto {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    createdAt: row.createdAt.toISOString(),
    address: row.address ?? undefined,
  };
}

export function formatOrderDisplayAddress(params: {
  rawAddress: string;
  destination: DeliveryDestination;
  tehranZone?: TehranZone | null;
  paymentMethod: PaymentMethod;
  postalCode?: string | null;
  shippingFee: number;
}): string {
  const cleanAddress = params.rawAddress.trim();
  if (cleanAddress.startsWith('[')) {
    return cleanAddress;
  }

  if (params.destination === 'other') {
    const postalText = params.postalCode?.trim()
      ? ` | کد پستی: ${params.postalCode.trim()}`
      : '';
    return `[سایر شهرها - پست پیشتاز | آنلاین] ${cleanAddress}${postalText}`;
  }

  const zoneText =
    params.tehranZone === 'piroozi'
      ? 'پیروزی (ارسال رایگان)'
      : params.tehranZone === 'hakimieh'
        ? 'حکیمیه (ارسال رایگان)'
        : `سایر مناطق تهران (کرایه پیک: ${formatPersianNumber(params.shippingFee)} ت)`;
  const payText =
    params.paymentMethod === 'online' ? 'پرداخت آنلاین' : 'پرداخت در محل';

  return `[تحویل پیک تهران - ${zoneText} | ${payText}] ${cleanAddress}`;
}

export function toOrderDto(
  orderRow: DbOrderRow,
  items: DbOrderItemRow[],
): OrderDto {
  const firstItem = items[0];
  const destination: DeliveryDestination =
    orderRow.destination === 'other' ? 'other' : 'tehran';
  const tehranZone: TehranZone | null =
    orderRow.tehranZone === 'piroozi' ||
    orderRow.tehranZone === 'hakimieh' ||
    orderRow.tehranZone === 'other_tehran'
      ? orderRow.tehranZone
      : 'piroozi';
  const paymentMethod: PaymentMethod =
    orderRow.paymentMethod === 'online' ? 'online' : 'cod';

  const displayAddress = formatOrderDisplayAddress({
    rawAddress: orderRow.customerAddress,
    destination,
    tehranZone,
    paymentMethod,
    postalCode: orderRow.postalCode,
    shippingFee: orderRow.shippingFee,
  });

  return {
    id: orderRow.id,
    productId: firstItem?.productId ?? '',
    weightGrams: firstItem?.weightGrams ?? 0,
    quantity: firstItem?.quantity ?? 1,
    blend: firstItem?.blend,
    grind: firstItem?.grind,
    grindType: firstItem?.grindType ?? '',
    finalPrice: orderRow.finalPrice,
    shippingFee: orderRow.shippingFee,
    destination,
    tehranZone,
    paymentMethod,
    postalCode: orderRow.postalCode ?? null,
    customerName: orderRow.customerName,
    customerPhone: orderRow.customerPhone,
    customerAddress: displayAddress,
    createdAt: orderRow.createdAt.toISOString(),
    status: orderRow.status,
  };
}
