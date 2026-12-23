import { and, eq, inArray, isNull } from 'drizzle-orm';
import type { DbClient, DbTransaction } from '../db';

export type ResolvedCartLine =
  | {
      itemType: 'custom_blend';
      sectionId: string | null;
      productId: string;
      itemTitle: string;
      unitLabel: string;
      weightGrams: number;
      quantity: number;
      blend: string;
      grind: string;
      arabicaPct: number;
      robustaPct: number;
      lineBasePrice: number;
    }
  | {
      itemType: 'standard_sku';
      sectionId: string;
      catalogItemId: string;
      itemTitle: string;
      unitLabel: string;
      quantity: number;
      unitPrice: number;
      trackStock: boolean;
      lineBasePrice: number;
    };

export interface IncomingNormalizedCartLine {
  itemType: 'custom_blend' | 'standard_sku';
  productId?: string;
  blendOptionId?: string;
  grindOptionId?: string;
  weightGrams?: number;
  blend?: string;
  grind?: string;
  catalogItemId?: string;
  quantity: number;
}

export interface ServerCartResolution {
  lines: ResolvedCartLine[];
  pricingByProduct: Map<string, ProductPricing>;
  primaryProductId: string | null;
  primaryPricing: ProductPricing | null;
  totalEspressoWeightGrams: number;
}

export function normalizeLegacyOrV2CartLines(input: {
  cartItems?: ReadonlyArray<IncomingNormalizedCartLine>;
  productId?: string;
  items?: ReadonlyArray<{
    weightGrams: number;
    quantity: number;
    blend: string;
    grind?: string;
  }>;
  weightGrams?: number;
  quantity?: number;
  blend?: string;
  grind?: string;
}): IncomingNormalizedCartLine[] {
  if (input.cartItems && input.cartItems.length > 0) {
    return [...input.cartItems];
  }

  if (!input.productId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'سبد خرید خالی است یا شناسه کالا ارسال نشده است.',
    });
  }

  if (input.items && input.items.length > 0) {
    return input.items.map((it) => ({
      itemType: 'custom_blend' as const,
      productId: input.productId,
      weightGrams: it.weightGrams,
      quantity: it.quantity,
      blend: it.blend,
      grind: it.grind,
    }));
  }

  if (!input.weightGrams || !input.quantity || !input.blend) {
    throw createError({
      statusCode: 400,
      statusMessage: 'اطلاعات آیتم سفارش ناقص است.',
    });
  }

  return [
    {
      itemType: 'custom_blend',
      productId: input.productId,
      weightGrams: input.weightGrams,
      quantity: input.quantity,
      blend: input.blend,
      grind: input.grind,
    },
  ];
}

export async function resolveCartLinesForServer(params: {
  executor: DbClient | DbTransaction;
  lines: ReadonlyArray<IncomingNormalizedCartLine>;
  siteContent: SiteContent;
  requireGrind: boolean;
}): Promise<ServerCartResolution> {
  const { executor, lines, siteContent, requireGrind } = params;

  if (lines.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'سبد خرید شما خالی است.',
    });
  }

  const productIds = Array.from(
    new Set(
      lines
        .filter((l) => l.itemType === 'custom_blend' && l.productId)
        .map((l) => l.productId!),
    ),
  );
  const catalogIds = Array.from(
    new Set(
      lines
        .filter((l) => l.itemType === 'standard_sku' && l.catalogItemId)
        .map((l) => l.catalogItemId!),
    ),
  );

  const [sectionRows, productRows, pricingRows, weightRows, blendRows, grindRows, catalogRows] =
    await Promise.all([
      executor.select().from(storeSections),
      productIds.length > 0
        ? executor
            .select()
            .from(products)
            .where(
              and(
                inArray(products.id, productIds),
                isNull(products.deletedAt),
                eq(products.isActive, true),
              ),
            )
        : Promise.resolve([]),
      productIds.length > 0
        ? executor
            .select()
            .from(pricing)
            .where(inArray(pricing.productId, productIds))
        : Promise.resolve([]),
      productIds.length > 0
        ? executor
            .select()
            .from(espressoWeightOptions)
            .where(
              and(
                inArray(espressoWeightOptions.productId, productIds),
                isNull(espressoWeightOptions.deletedAt),
                eq(espressoWeightOptions.isActive, true),
              ),
            )
        : Promise.resolve([]),
      productIds.length > 0
        ? executor
            .select()
            .from(espressoBlendOptions)
            .where(
              and(
                inArray(espressoBlendOptions.productId, productIds),
                isNull(espressoBlendOptions.deletedAt),
                eq(espressoBlendOptions.isActive, true),
              ),
            )
        : Promise.resolve([]),
      productIds.length > 0
        ? executor
            .select()
            .from(espressoGrindOptions)
            .where(
              and(
                inArray(espressoGrindOptions.productId, productIds),
                isNull(espressoGrindOptions.deletedAt),
                eq(espressoGrindOptions.isActive, true),
              ),
            )
        : Promise.resolve([]),
      catalogIds.length > 0
        ? executor
            .select()
            .from(catalogItems)
            .where(
              and(
                inArray(catalogItems.id, catalogIds),
                isNull(catalogItems.deletedAt),
                eq(catalogItems.isActive, true),
              ),
            )
        : Promise.resolve([]),
    ]);

  const sectionsMap = new Map(sectionRows.map((s) => [s.id, s]));
  const productsMap = new Map(productRows.map((p) => [p.id, p]));
  const pricingByProduct = new Map<string, ProductPricing>(
    pricingRows.map((p) => [
      p.productId,
      {
        pricePerKgArabica: p.pricePerKgArabica,
        pricePerKgRobusta: p.pricePerKgRobusta,
      },
    ]),
  );
  const catalogMap = new Map(catalogRows.map((c) => [c.id, c]));

  const resolved: ResolvedCartLine[] = [];
  let totalEspressoWeightGrams = 0;

  for (const line of lines) {
    if (line.itemType === 'standard_sku') {
      if (!line.catalogItemId) {
        throw createError({
          statusCode: 400,
          statusMessage: 'شناسه یکی از محصولات بسته‌ای نامعتبر است.',
        });
      }

      const itemRow = catalogMap.get(line.catalogItemId);
      if (!itemRow) {
        throw createError({
          statusCode: 400,
          statusMessage:
            'یکی از محصولات انتخاب‌شده در سبد خرید شما ناموجود یا غیرفعال شده است.',
        });
      }

      const sectionRow = sectionsMap.get(itemRow.sectionId);
      if (!sectionRow || !sectionRow.isActive) {
        throw createError({
          statusCode: 400,
          statusMessage: `بخش «${sectionRow?.title ?? 'محصول'}» در حال حاضر غیرفعال است.`,
        });
      }

      const lineBasePrice = itemRow.price * line.quantity;
      resolved.push({
        itemType: 'standard_sku',
        sectionId: itemRow.sectionId,
        catalogItemId: itemRow.id,
        itemTitle: itemRow.title,
        unitLabel: itemRow.unitLabel,
        quantity: line.quantity,
        unitPrice: itemRow.price,
        trackStock: itemRow.trackStock,
        lineBasePrice,
      });
      continue;
    }

    if (!line.productId || !line.weightGrams) {
      throw createError({
        statusCode: 400,
        statusMessage: 'اطلاعات بسته اسپرسو ناقص است.',
      });
    }

    const productRow = productsMap.get(line.productId);
    if (!productRow) {
      throw createError({
        statusCode: 400,
        statusMessage: 'محصول اسپرسو انتخاب‌شده فعال نیست یا یافت نشد.',
      });
    }

    if (productRow.sectionId) {
      const sectionRow = sectionsMap.get(productRow.sectionId);
      if (sectionRow && !sectionRow.isActive) {
        throw createError({
          statusCode: 400,
          statusMessage: `بخش «${sectionRow.title}» در حال حاضر غیرفعال است.`,
        });
      }
    }

    const pricingObj = pricingByProduct.get(productRow.id);
    if (!pricingObj) {
      throw createError({
        statusCode: 500,
        statusMessage: 'اطلاعات قیمت‌گذاری محصول اسپرسو یافت نشد.',
      });
    }

    const prodWeights = weightRows.filter((w) => w.productId === productRow.id);
    const matchesPresetWeight = prodWeights.some(
      (w) => w.weightGrams === line.weightGrams,
    );
    if (!matchesPresetWeight && prodWeights.length > 0) {
      if (!productRow.allowCustomWeight) {
        throw createError({
          statusCode: 400,
          statusMessage: 'وزن انتخاب‌شده در فهرست وزن‌های مجاز فروشگاه نیست.',
        });
      }
      if (
        line.weightGrams < productRow.minCustomWeightGrams ||
        line.weightGrams > productRow.maxCustomWeightGrams
      ) {
        throw createError({
          statusCode: 400,
          statusMessage: `وزن دلخواه باید بین ${formatPersianNumber(productRow.minCustomWeightGrams)} تا ${formatPersianNumber(productRow.maxCustomWeightGrams)} گرم باشد.`,
        });
      }
    }

    const prodBlends = blendRows.filter((b) => b.productId === productRow.id);
    let blendTitle: string;
    let arabicaPct: number;
    let robustaPct: number;

    if (prodBlends.length > 0) {
      const matchedBlend =
        (line.blendOptionId
          ? prodBlends.find((b) => b.id === line.blendOptionId)
          : undefined) ??
        (line.blend
          ? prodBlends.find((b) => b.title === line.blend)
          : undefined);

      if (!matchedBlend) {
        throw createError({
          statusCode: 400,
          statusMessage: 'ترکیب دانه انتخاب‌شده معتبر یا فعال نیست.',
        });
      }
      blendTitle = matchedBlend.title;
      arabicaPct = matchedBlend.arabicaPct;
      robustaPct = matchedBlend.robustaPct;
    } else {
      const fallbackProfile = line.blend
        ? findBlendProfile(line.blend, siteContent.product.blends)
        : null;
      if (!fallbackProfile || !line.blend) {
        throw createError({
          statusCode: 400,
          statusMessage: 'ترکیب دانه انتخاب‌شده نامعتبر است.',
        });
      }
      const pct = normalizeBlendPercentages(
        fallbackProfile.arabica,
        fallbackProfile.robusta,
      );
      blendTitle = line.blend;
      arabicaPct = pct.arabicaPct;
      robustaPct = pct.robustaPct;
    }

    let grindTitle = line.grind ?? '';
    if (requireGrind) {
      const prodGrinds = grindRows.filter((g) => g.productId === productRow.id);
      if (prodGrinds.length > 0) {
        const matchedGrind =
          (line.grindOptionId
            ? prodGrinds.find((g) => g.id === line.grindOptionId)
            : undefined) ??
          (line.grind
            ? prodGrinds.find((g) => g.title === line.grind)
            : undefined);

        if (!matchedGrind) {
          throw createError({
            statusCode: 400,
            statusMessage: 'نوع آسیاب انتخاب‌شده معتبر یا فعال نیست.',
          });
        }
        grindTitle = matchedGrind.title;
      } else {
        const allowedLegacyGrinds = new Set(
          siteContent.product.grinds.map((g) => g.value),
        );
        if (!line.grind || !allowedLegacyGrinds.has(line.grind)) {
          throw createError({
            statusCode: 400,
            statusMessage: 'نوع آسیاب انتخاب‌شده نامعتبر است.',
          });
        }
        grindTitle = line.grind;
      }
    }

    const { lineBasePrice } = calculateCustomBlendLinePrice({
      pricing: pricingObj,
      weightGrams: line.weightGrams,
      quantity: line.quantity,
      arabicaPct,
      robustaPct,
    });

    totalEspressoWeightGrams += line.weightGrams * line.quantity;

    resolved.push({
      itemType: 'custom_blend',
      sectionId: productRow.sectionId ?? null,
      productId: productRow.id,
      itemTitle: productRow.name,
      unitLabel: `${formatPersianNumber(line.weightGrams)} گرم`,
      weightGrams: line.weightGrams,
      quantity: line.quantity,
      blend: blendTitle,
      grind: grindTitle,
      arabicaPct,
      robustaPct,
      lineBasePrice,
    });
  }

  const primaryProductId = productIds[0] ?? null;
  const primaryPricing = primaryProductId
    ? (pricingByProduct.get(primaryProductId) ?? null)
    : null;

  return {
    lines: resolved,
    pricingByProduct,
    primaryProductId,
    primaryPricing,
    totalEspressoWeightGrams,
  };
}
