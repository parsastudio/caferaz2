import { and, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'شناسه نامعتبر است.' });
  }

  const input = await readValidatedBody(
    event,
    UpdateEspressoBlendOptionInputSchema,
    'اطلاعات ویرایش ترکیب نامعتبر است.',
  );

  const [updated] = await db
    .update(espressoBlendOptions)
    .set({
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
      ...(input.arabicaPct !== undefined
        ? { arabicaPct: input.arabicaPct }
        : {}),
      ...(input.robustaPct !== undefined
        ? { robustaPct: input.robustaPct }
        : {}),
      ...(input.caffeine !== undefined ? { caffeine: input.caffeine } : {}),
      ...(input.body !== undefined ? { body: input.body } : {}),
      ...(input.aroma !== undefined ? { aroma: input.aroma } : {}),
      ...(input.tasteNote !== undefined ? { tasteNote: input.tasteNote } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(espressoBlendOptions.id, id),
        isNull(espressoBlendOptions.deletedAt),
      ),
    )
    .returning();

  if (!updated) {
    throw createError({
      statusCode: 404,
      statusMessage: 'ترکیب مورد نظر یافت نشد.',
    });
  }

  invalidateEspressoCache(updated.productId);

  return {
    success: true,
    message: 'ترکیب با موفقیت به‌روزرسانی شد.',
    option: toEspressoBlendOptionDto(updated),
  };
});
