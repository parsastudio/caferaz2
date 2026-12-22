export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه سوال نامعتبر است.',
    });
  }

  const current = await getFaqsFromDb();
  const filtered = current.filter((f) => f.id !== id);
  if (filtered.length === current.length) {
    throw createError({
      statusCode: 404,
      statusMessage: 'سوال متداول مورد نظر یافت نشد.',
    });
  }
  await saveFaqsToDb(filtered);

  return {
    success: true,
    message: 'سوال متداول با موفقیت حذف گردید.',
  };
});
