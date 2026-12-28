type DbStoreSectionRow = typeof storeSections.$inferSelect;
type DbProductRow = typeof products.$inferSelect;
type DbPricingRow = typeof pricing.$inferSelect;
type DbWeightOptionRow = typeof espressoWeightOptions.$inferSelect;
type DbBlendOptionRow = typeof espressoBlendOptions.$inferSelect;
type DbGrindOptionRow = typeof espressoGrindOptions.$inferSelect;
type DbCatalogItemRow = typeof catalogItems.$inferSelect;
type DbMediaAssetRow = typeof mediaAssets.$inferSelect;
type DbCouponRow = typeof coupons.$inferSelect;
type DbOrderRow = typeof orders.$inferSelect;
type DbOrderItemRow = typeof orderItems.$inferSelect;
type DbUserRow = typeof users.$inferSelect;

export function toStoreSectionDto(row: DbStoreSectionRow): StoreSectionDto {
  const parsedSlug = StoreSectionSlugSchema.safeParse(row.slug);
  return {
    id: row.id,
    slug: parsedSlug.success ? parsedSlug.data : 'espresso',
    archetype: row.archetype,
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    coverImageUrl: row.coverImageUrl ?? null,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
  };
}

export function toEspressoWeightOptionDto(
  row: DbWeightOptionRow,
): EspressoWeightOptionDto {
  return {
    id: row.id,
    productId: row.productId,
    weightGrams: row.weightGrams,
    label: row.label,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
  };
}

export function toEspressoBlendOptionDto(
  row: DbBlendOptionRow,
): EspressoBlendOptionDto {
  return {
    id: row.id,
    productId: row.productId,
    title: row.title,
    description: row.description,
    imageUrl: row.imageUrl ?? null,
    arabicaPct: row.arabicaPct,
    robustaPct: row.robustaPct,
    caffeine: row.caffeine,
    body: row.body,
    aroma: row.aroma,
    tasteNote: row.tasteNote,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
  };
}

export function toEspressoGrindOptionDto(
  row: DbGrindOptionRow,
): EspressoGrindOptionDto {
  return {
    id: row.id,
    productId: row.productId,
    title: row.title,
    description: row.description,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
  };
}

export function toCatalogItemDto(row: DbCatalogItemRow): CatalogItemDto {
  return {
    id: row.id,
    sectionId: row.sectionId,
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    unitLabel: row.unitLabel,
    price: row.price,
    stockCount: row.stockCount,
    trackStock: row.trackStock,
    imageUrl: row.imageUrl ?? null,
    badgeText: row.badgeText ?? null,
    isFeatured: row.isFeatured,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toMediaAssetDto(row: DbMediaAssetRow): MediaAssetDto {
  return {
    id: row.id,
    filename: row.filename,
    url: `/media/${row.filename}`,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    width: row.width,
    height: row.height,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toProductDto(
  product: DbProductRow,
  pricingRow: DbPricingRow | null | undefined,
  lastRoastDate: string | null = null,
): ProductDto {
  return {
    id: product.id,
    sectionId: product.sectionId ?? null,
    name: product.name,
    description: product.description,
    stockArabicaGrams: product.stockArabicaGrams,
    stockRobustaGrams: product.stockRobustaGrams,
    allowCustomWeight: product.allowCustomWeight,
    minCustomWeightGrams: product.minCustomWeightGrams,
    maxCustomWeightGrams: product.maxCustomWeightGrams,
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
    scope: row.scope,
    discountType: row.discountType,
    discountValue: row.discountValue,
    productId: row.productId ?? undefined,
    sectionId: row.sectionId ?? undefined,
    minWeightGrams: row.minWeightGrams ?? undefined,
    minOrderAmount: row.minOrderAmount ?? undefined,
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
    birthDate: row.birthDate ?? undefined,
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
    params.shippingFee > 0
      ? `هزینه ارسال: ${formatPersianNumber(params.shippingFee)} ت`
      : `هزینه ارسال: ${POSTPAID_SHIPPING_LABEL}`;

  const onlineLabel =
    params.paymentStatus === 'paid'
      ? 'پرداخت آنلاین (تسویه‌شده)'
      : 'پرداخت آنلاین (در انتظار هماهنگی/تسویه)';

  const areaLabel = params.destination === 'other' ? 'سایر شهرها (تیپاکس)' : 'تهران (تیپاکس)';
  const payText =
    params.destination === 'other' || params.paymentMethod === 'online'
      ? onlineLabel
      : 'پرداخت مبلغ کالا در محل';
  const postalText = params.postalCode?.trim()
    ? ` | کد پستی: ${params.postalCode.trim()}`
    : '';

  return `[${areaLabel} | ${shippingText} | ${payText}] ${cleanAddress}${postalText}`;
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

  const shippingLabel =
    orderRow.shippingFee > 0
      ? `${formatPersianNumber(orderRow.shippingFee)} تومان`
      : orderRow.customerAddress.includes(`هزینه ارسال: ${FREE_SHIPPING_LABEL}`)
        ? FREE_SHIPPING_LABEL
        : POSTPAID_SHIPPING_LABEL;

  const displayAddress = formatOrderDisplayAddress({
    rawAddress: orderRow.customerAddress,
    destination,
    paymentMethod,
    paymentStatus,
    postalCode: orderRow.postalCode,
    shippingFee: orderRow.shippingFee,
  });

  const mappedItems: OrderItemDto[] = items.map((item) => ({
    itemType: item.itemType,
    sectionId: item.sectionId ?? null,
    catalogItemId: item.catalogItemId ?? null,
    itemTitle: item.itemTitle || '',
    unitLabel: item.unitLabel ?? null,
    weightGrams: item.weightGrams ?? 0,
    quantity: item.quantity,
    blend: item.blend ?? '',
    grind: item.grind ?? '',
    arabicaPctSnapshot: item.arabicaPctSnapshot ?? null,
    robustaPctSnapshot: item.robustaPctSnapshot ?? null,
    unitPrice: item.unitPrice,
    lineTotal: item.lineTotal,
  }));

  const totalWeightGrams = items.reduce(
    (sum, item) => sum + (item.weightGrams ?? 0) * item.quantity,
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
      .map((it, idx) => {
        if (it.itemType === 'standard_sku') {
          const unit = it.unitLabel ? ` (${it.unitLabel})` : '';
          return `ردیف ${toPersianDigits(idx + 1)}: ${it.itemTitle}${unit} × ${toPersianDigits(it.quantity)}`;
        }
        return `بسته ${toPersianDigits(idx + 1)} (${formatPersianNumber(it.weightGrams ?? 0)} گرم × ${toPersianDigits(it.quantity)}): ${it.blend ?? ''} - ${it.grind ?? ''}`;
      })
      .join(' | ');
  } else if (firstItem?.itemType === 'standard_sku') {
    const unit = firstItem.unitLabel ? ` (${firstItem.unitLabel})` : '';
    grindTypeSummary = `${firstItem.itemTitle}${unit}`;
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
    shippingLabel,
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
