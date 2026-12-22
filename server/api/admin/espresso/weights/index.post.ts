import { and, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const input = await readValidatedBody(
    event,
    CreateEspressoWeightOptionInputSchema,
    'اطلاعات وزن جدید نامعتبر است.',
  );

  const [productRow] = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.id, input.productId), isNull(products.deletedAt)))
    .limit(1);

  if (!productRow) {
    throw createError({
      statusCode: 404,
      statusMessage: 'محصول اسپرسو یافت نشد.',
    });
  }

  const [created] = await db
    .insert(espressoWeightOptions)
    .values({
      id: generateId('wopt'),
      productId: input.productId,
      weightGrams: input.weightGrams,
      label: input.label,
      isActive: input.isActive,
      sortOrder: input.sortOrder,
    })
    .returning();

  invalidateEspressoCache(input.productId);

  return {
    success: true,
    message: 'گزینه وزن جدید افزوده شد.',
    option: toEspressoWeightOptionDto(created!),
  };
});
