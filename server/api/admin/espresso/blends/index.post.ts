import { and, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const input = await readValidatedBody(
    event,
    CreateEspressoBlendOptionInputSchema,
    'اطلاعات ترکیب (بلند) جدید نامعتبر است.',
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
    .insert(espressoBlendOptions)
    .values({
      id: generateId('bopt'),
      productId: input.productId,
      title: input.title,
      description: input.description,
      imageUrl: input.imageUrl ?? null,
      arabicaPct: input.arabicaPct,
      robustaPct: input.robustaPct,
      caffeine: input.caffeine,
      body: input.body,
      aroma: input.aroma,
      tasteNote: input.tasteNote,
      isActive: input.isActive,
      sortOrder: input.sortOrder,
    })
    .returning();

  invalidateEspressoCache(input.productId);

  return {
    success: true,
    message: 'ترکیب جدید با موفقیت اضافه شد.',
    option: toEspressoBlendOptionDto(created!),
  };
});
