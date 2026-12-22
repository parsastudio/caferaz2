import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه بخش نامعتبر است.',
    });
  }

  const input = await readValidatedBody(
    event,
    UpdateStoreSectionInputSchema,
    'اطلاعات ویرایش بخش نامعتبر است.',
  );

  const [updated] = await db
    .update(storeSections)
    .set({
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.subtitle !== undefined ? { subtitle: input.subtitle } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.coverImageUrl !== undefined
        ? { coverImageUrl: input.coverImageUrl }
        : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      updatedAt: new Date(),
    })
    .where(eq(storeSections.id, id))
    .returning();

  if (!updated) {
    throw createError({
      statusCode: 404,
      statusMessage: 'بخش مورد نظر یافت نشد.',
    });
  }

  invalidateStoreSectionsCache();

  return {
    success: true,
    message: 'اطلاعات بخش با موفقیت ذخیره شد.',
    section: toStoreSectionDto(updated),
  };
});
