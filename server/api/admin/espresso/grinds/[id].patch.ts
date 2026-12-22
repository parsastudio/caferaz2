import { and, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'شناسه نامعتبر است.' });
  }

  const input = await readValidatedBody(
    event,
    UpdateEspressoGrindOptionInputSchema,
    'اطلاعات ویرایش نوع آسیاب نامعتبر است.',
  );

  const [updated] = await db
    .update(espressoGrindOptions)
    .set({
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(espressoGrindOptions.id, id),
        isNull(espressoGrindOptions.deletedAt),
      ),
    )
    .returning();

  if (!updated) {
    throw createError({
      statusCode: 404,
      statusMessage: 'نوع آسیاب مورد نظر یافت نشد.',
    });
  }

  invalidateEspressoCache(updated.productId);

  return {
    success: true,
    message: 'نوع آسیاب به‌روزرسانی شد.',
    option: toEspressoGrindOptionDto(updated),
  };
});
