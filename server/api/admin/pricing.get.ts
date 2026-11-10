import { and, asc, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const [productRow] = await db
    .select()
    .from(products)
    .where(and(isNull(products.deletedAt), eq(products.isActive, true)))
    .orderBy(asc(products.createdAt))
    .limit(1);

  if (!productRow) {
    throw createError({
      statusCode: 404,
      statusMessage: 'محصول فعالی در سیستم یافت نشد.',
    });
  }

  const [pricingRows, tehranDeliveryFee, lastRoastDate] = await Promise.all([
    db
      .select()
      .from(pricing)
      .where(eq(pricing.productId, productRow.id))
      .limit(1),
    getTehranDeliveryFeeFromDb(),
    getLastRoastDateFromDb(),
  ]);

  return {
    product: toProductDto(
      productRow,
      pricingRows[0] ?? null,
      tehranDeliveryFee,
      lastRoastDate,
    ),
  };
});
