import { and, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'شناسه نامعتبر است.' });
  }

  const input = await readValidatedBody(
    event,
    UpdateEspressoWeightOptionInputSchema,
    'اطلاعات ویرایش وزن نامعتبر است.',
  );

  const [updated] = await db
    .update(espressoWeightOptions)
    .set({
      ...(input.weightGrams !== undefined
        ? { weightGrams: input.weightGrams }
        : {}),
      ...(input.label !== undefined ? { label: input.label } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(espressoWeightOptions.id, id),
        isNull(espressoWeightOptions.deletedAt),
      ),
    )
    .returning();

  if (!updated) {
    throw createError({
      statusCode: 404,
      statusMessage: 'گزینه وزن مورد نظر یافت نشد.',
    });
  }

  invalidateEspressoCache(updated.productId);

  return {
    success: true,
    message: 'گزینه وزن به‌روزرسانی شد.',
    option: toEspressoWeightOptionDto(updated),
  };
});
