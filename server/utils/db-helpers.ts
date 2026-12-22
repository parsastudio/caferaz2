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
      'free_shipping_min_weight_grams',
      'last_roast_date',
    ]),
  ]);

  const tehranFeeRaw = opts.get('tehran_delivery_fee');
  const otherFeeRaw = opts.get('other_cities_delivery_fee');
  const freeMinRaw = opts.get('free_shipping_min_weight_grams');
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
  const freeShippingMinWeightGrams =
    freeMinRaw === undefined
      ? DEFAULT_FREE_SHIPPING_MIN_WEIGHT_GRAMS
      : freeMinRaw === null || freeMinRaw === 0
        ? null
        : typeof freeMinRaw === 'number' &&
            Number.isFinite(freeMinRaw) &&
            freeMinRaw >= 500
          ? Math.floor(freeMinRaw)
          : null;
  const lastRoastDate = typeof roastRaw === 'string' ? roastRaw : null;

  return toProductDto(
    target,
    pricingRows[0] ?? null,
    tehranDeliveryFee,
    otherCitiesDeliveryFee,
    freeShippingMinWeightGrams,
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
      productId: orderItems.productId,
      weightGrams: orderItems.weightGrams,
      quantity: orderItems.quantity,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  const gramsByProduct = new Map<string, number>();
  for (const item of items) {
    const current = gramsByProduct.get(item.productId) ?? 0;
    gramsByProduct.set(
      item.productId,
      current + item.weightGrams * item.quantity,
    );
  }

  for (const [productId, returnGrams] of gramsByProduct.entries()) {
    await tx
      .update(products)
      .set({
        stockGrams: sql`${products.stockGrams} + ${returnGrams}`,
      })
      .where(eq(products.id, productId));
  }
}
