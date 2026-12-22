import { and, asc, desc, eq, isNull, sql, type SQL } from 'drizzle-orm';
import type { H3Event } from 'h3';
import type { z } from 'zod';
import type { DbClient, DbTransaction } from '../db';

export async function readValidatedBody<T extends z.ZodTypeAny>(
  event: H3Event,
  schema: T,
  fallbackMessage = 'اطلاعات ارسالی نامعتبر است.',
): Promise<z.output<T>> {
  const body = await readBody(event);
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || fallbackMessage,
    });
  }

  return parsed.data;
}

export async function getActiveMainProduct(
  executor: DbClient | DbTransaction = db,
) {
  const [productRow] = await executor
    .select()
    .from(products)
    .where(and(isNull(products.deletedAt), eq(products.isActive, true)))
    .orderBy(asc(products.createdAt))
    .limit(1);

  return productRow ?? null;
}

export async function getFullProductDto(
  productRow?: typeof products.$inferSelect | null,
): Promise<ProductDto | null> {
  const target = productRow ?? (await getActiveMainProduct());
  if (!target) return null;

  const [pricingRows, opts] = await Promise.all([
    db
      .select()
      .from(pricing)
      .where(eq(pricing.productId, target.id))
      .limit(1),
    getOptionsMap([
      'tehran_delivery_fee',
      'other_cities_delivery_fee',
      'last_roast_date',
    ]),
  ]);

  const tehranFeeRaw = opts.get('tehran_delivery_fee');
  const otherFeeRaw = opts.get('other_cities_delivery_fee');
  const roastRaw = opts.get('last_roast_date');

  const tehranDeliveryFee =
    typeof tehranFeeRaw === 'number' &&
    Number.isFinite(tehranFeeRaw) &&
    tehranFeeRaw >= 0
      ? Math.floor(tehranFeeRaw)
      : DEFAULT_TEHRAN_DELIVERY_FEE;
  const otherCitiesDeliveryFee =
    typeof otherFeeRaw === 'number' &&
    Number.isFinite(otherFeeRaw) &&
    otherFeeRaw >= 0
      ? Math.floor(otherFeeRaw)
      : DEFAULT_OTHER_CITIES_DELIVERY_FEE;
  const lastRoastDate = typeof roastRaw === 'string' ? roastRaw : null;

  return toProductDto(
    target,
    pricingRows[0] ?? null,
    tehranDeliveryFee,
    otherCitiesDeliveryFee,
    lastRoastDate,
  );
}

export async function getOrdersWithItems(
  whereClause?: SQL,
  pagination?: { limit?: number; offset?: number },
): Promise<OrderDto[]> {
  const rows = await db.query.orders.findMany({
    where: whereClause,
    orderBy: [desc(orders.createdAt)],
    limit: pagination?.limit,
    offset: pagination?.offset,
    with: {
      orderItems: true,
    },
  });

  return rows.map((row) => toOrderDto(row, row.orderItems));
}

export async function restockOrderItems(
  tx: DbTransaction,
  orderId: string,
): Promise<void> {
  const items = await tx
    .select({
      itemType: orderItems.itemType,
      productId: orderItems.productId,
      catalogItemId: orderItems.catalogItemId,
      weightGrams: orderItems.weightGrams,
      quantity: orderItems.quantity,
      blend: orderItems.blend,
      arabicaPctSnapshot: orderItems.arabicaPctSnapshot,
      robustaPctSnapshot: orderItems.robustaPctSnapshot,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  const beansByProduct = new Map<
    string,
    { arabicaGrams: number; robustaGrams: number }
  >();
  const qtyByCatalogItem = new Map<string, number>();

  for (const item of items) {
    if (item.itemType === 'standard_sku') {
      if (item.catalogItemId) {
        qtyByCatalogItem.set(
          item.catalogItemId,
          (qtyByCatalogItem.get(item.catalogItemId) ?? 0) + item.quantity,
        );
      }
      continue;
    }

    if (!item.productId || !item.weightGrams) continue;

    const fallbackPct = parseBlendPercentagesFromLabel(item.blend) ?? {
      arabicaPct: 50,
      robustaPct: 50,
    };
    const req = calculateBlendBeanRequirements(
      item.weightGrams,
      item.quantity,
      item.arabicaPctSnapshot ?? fallbackPct.arabicaPct,
      item.robustaPctSnapshot ?? fallbackPct.robustaPct,
    );

    const existing = beansByProduct.get(item.productId) ?? {
      arabicaGrams: 0,
      robustaGrams: 0,
    };
    beansByProduct.set(item.productId, {
      arabicaGrams: existing.arabicaGrams + req.arabicaGrams,
      robustaGrams: existing.robustaGrams + req.robustaGrams,
    });
  }

  const sortedProductIds = Array.from(beansByProduct.keys()).sort();
  for (const productId of sortedProductIds) {
    const ret = beansByProduct.get(productId)!;
    await tx
      .update(products)
      .set({
        stockArabicaGrams: sql`${products.stockArabicaGrams} + ${ret.arabicaGrams}`,
        stockRobustaGrams: sql`${products.stockRobustaGrams} + ${ret.robustaGrams}`,
      })
      .where(eq(products.id, productId));
  }

  const sortedCatalogIds = Array.from(qtyByCatalogItem.keys()).sort();
  for (const catalogItemId of sortedCatalogIds) {
    const returnQty = qtyByCatalogItem.get(catalogItemId)!;
    await tx
      .update(catalogItems)
      .set({
        stockCount: sql`${catalogItems.stockCount} + ${returnQty}`,
      })
      .where(
        and(
          eq(catalogItems.id, catalogItemId),
          eq(catalogItems.trackStock, true),
        ),
      );
  }
}
