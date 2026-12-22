type DbProductRow = typeof products.$inferSelect;
type DbPricingRow = typeof pricing.$inferSelect;
type DbCouponRow = typeof coupons.$inferSelect;
type DbOrderRow = typeof orders.$inferSelect;
type DbOrderItemRow = typeof orderItems.$inferSelect;
type DbUserRow = typeof users.$inferSelect;

export function toProductDto(
  product: DbProductRow,
  pricingRow: DbPricingRow | null | undefined,
  tehranDeliveryFee = DEFAULT_TEHRAN_DELIVERY_FEE,
  otherCitiesDeliveryFee = DEFAULT_OTHER_CITIES_DELIVERY_FEE,
  freeShippingMinWeightGrams: number | null = DEFAULT_FREE_SHIPPING_MIN_WEIGHT_GRAMS,
  lastRoastDate: string | null = null,
): ProductDto {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    stockGrams: product.stockGrams,
    tehranDeliveryFee,
    otherCitiesDeliveryFee,
    freeShippingMinWeightGrams,
    lastRoastDate,
    pricing: pricingRow
      ? {
          pricePerKgArabica: pricingRow.pricePerKgArabica,
          pricePerKgRobusta: pricingRow.pricePerKgRobusta,
        }
      : null,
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
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  postalCode?: string | null;
  shippingFee: number;
}): string {
  const cleanAddress = params.rawAddress.trim();
  if (cleanAddress.startsWith('[')) {
    return cleanAddress;
  }

  const shippingText =
    params.shippingFee === 0
      ? 'ارسال رایگان حجمی'
      : `هزینه ارسال: ${formatPersianNumber(params.shippingFee)} ت`;

  const onlineLabel =
    params.paymentStatus === 'paid'
      ? 'پرداخت آنلاین (تسویه‌شده)'
      : 'پرداخت آنلاین (در انتظار هماهنگی/تسویه)';

  if (params.destination === 'other') {
    const postalText = params.postalCode?.trim()
      ? ` | کد پستی: ${params.postalCode.trim()}`
      : '';
    return `[سایر شهرها - پست پیشتاز (${shippingText}) | ${onlineLabel}] ${cleanAddress}${postalText}`;
  }

  const payText =
    params.paymentMethod === 'online' ? onlineLabel : 'پرداخت در محل';

  return `[تحویل پیک تهران (${shippingText}) | ${payText}] ${cleanAddress}`;
}

export function toOrderDto(
  orderRow: DbOrderRow,
  items: DbOrderItemRow[],
): OrderDto {
  const firstItem = items[0];
  const destination: DeliveryDestination =
    orderRow.destination === 'other' ? 'other' : 'tehran';
  const paymentMethod: PaymentMethod =
    orderRow.paymentMethod === 'online' ? 'online' : 'cod';
  const paymentStatus: PaymentStatus =
    orderRow.paymentStatus === 'paid'
      ? 'paid'
      : orderRow.paymentStatus === 'cod'
        ? 'cod'
        : 'unpaid';

  const displayAddress = formatOrderDisplayAddress({
    rawAddress: orderRow.customerAddress,
    destination,
    paymentMethod,
    paymentStatus,
    postalCode: orderRow.postalCode,
    shippingFee: orderRow.shippingFee,
  });

  const mappedItems = items.map((item) => ({
    weightGrams: item.weightGrams,
    quantity: item.quantity,
    blend: item.blend,
    grind: item.grind,
  }));

  const totalWeightGrams = items.reduce(
    (sum, item) => sum + item.weightGrams * item.quantity,
    0,
  );
  const totalPackagesCount = items.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  const blend = firstItem?.blend ?? '';
  const grind = firstItem?.grind ?? '';

  let grindTypeSummary = '';
  if (items.length > 1) {
    grindTypeSummary = items
      .map(
        (it, idx) =>
          `بسته ${toPersianDigits(idx + 1)} (${formatPersianNumber(it.weightGrams)} گرم × ${toPersianDigits(it.quantity)}): ${it.blend} - ${it.grind}`,
      )
      .join(' | ');
  } else if (blend && grind) {
    grindTypeSummary = `ترکیب: ${blend} | آسیاب: ${grind}`;
  }

  return {
    id: orderRow.id,
    productId: firstItem?.productId ?? '',
    items: mappedItems,
    weightGrams:
      items.length > 1 ? totalWeightGrams : (firstItem?.weightGrams ?? 0),
    quantity:
      items.length > 1 ? totalPackagesCount : (firstItem?.quantity ?? 1),
    blend,
    grind,
    grindType: grindTypeSummary,
    finalPrice: orderRow.finalPrice,
    shippingFee: orderRow.shippingFee,
    destination,
    paymentMethod,
    paymentStatus,
    postalCode: orderRow.postalCode ?? null,
    customerName: orderRow.customerName,
    customerPhone: orderRow.customerPhone,
    customerAddress: displayAddress,
    createdAt: orderRow.createdAt.toISOString(),
    status: orderRow.status,
  };
}
