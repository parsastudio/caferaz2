import { and, asc, desc, eq, isNull, sql, type SQL } from 'drizzle-orm';
import type { H3Event } from 'h3';
import type { z } from 'zod';
import type { DbClient, DbTransaction } from '../db';

export function resolveServerConfig() {
  const envTrustProxy = process.env.TRUST_PROXY === 'true';
  try {
    const config = useRuntimeConfig();
    return {
      databaseUrl: config.databaseUrl || process.env.DATABASE_URL || '',
      sessionSecret: config.sessionSecret || process.env.SESSION_SECRET || '',
      trustProxy: Boolean(config.trustProxy) || envTrustProxy,
      smsApiKey: config.smsApiKey || process.env.SMS_API_KEY || '',
      smsSender: config.smsSender || process.env.SMS_SENDER || '',
      smsPatternCode: config.smsPatternCode || process.env.SMS_PATTERN_CODE || '',
      smsProvider: (
        config.smsProvider ||
        process.env.SMS_PROVIDER ||
        'kavenegar'
      )
        .trim()
        .toLowerCase(),
    };
  } catch {
    return {
      databaseUrl: process.env.DATABASE_URL || '',
      sessionSecret: process.env.SESSION_SECRET || '',
      trustProxy: envTrustProxy,
      smsApiKey: process.env.SMS_API_KEY || '',
      smsSender: process.env.SMS_SENDER || '',
      smsPatternCode: process.env.SMS_PATTERN_CODE || '',
      smsProvider: (process.env.SMS_PROVIDER || 'kavenegar').trim().toLowerCase(),
    };
  }
}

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

  const [
    pricingRows,
    tehranDeliveryFee,
    otherCitiesDeliveryFee,
    freeShippingMinWeightGrams,
    lastRoastDate,
  ] = await Promise.all([
    db
      .select()
      .from(pricing)
      .where(eq(pricing.productId, target.id))
      .limit(1),
    getTehranDeliveryFeeFromDb(),
    getOtherCitiesDeliveryFeeFromDb(),
    getFreeShippingMinWeightGramsFromDb(),
    getLastRoastDateFromDb(),
  ]);

  return toProductDto(
    target,
    pricingRows[0] ?? null,
    tehranDeliveryFee,
    otherCitiesDeliveryFee,
    freeShippingMinWeightGrams,
    lastRoastDate,
  );
}

export async function getOrdersWithItems(whereClause?: SQL): Promise<OrderDto[]> {
  const rows = await db.query.orders.findMany({
    where: whereClause,
    orderBy: [desc(orders.createdAt)],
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
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  for (const item of items) {
    const returnGrams = item.weightGrams * item.quantity;
    await tx
      .update(products)
      .set({
        stockGrams: sql`${products.stockGrams} + ${returnGrams}`,
      })
      .where(eq(products.id, item.productId));
  }
}
