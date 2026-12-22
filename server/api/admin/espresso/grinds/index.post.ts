import { and, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const input = await readValidatedBody(
    event,
    CreateEspressoGrindOptionInputSchema,
    'اطلاعات نوع آسیاب نامعتبر است.',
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
    .insert(espressoGrindOptions)
    .values({
      id: generateId('gopt'),
      productId: input.productId,
      title: input.title,
      description: input.description,
      isActive: input.isActive,
      sortOrder: input.sortOrder,
    })
    .returning();

  invalidateEspressoCache(input.productId);

  return {
    success: true,
    message: 'نوع آسیاب جدید اضافه شد.',
    option: toEspressoGrindOptionDto(created!),
  };
});
