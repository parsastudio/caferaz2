export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه سوال نامعتبر است.',
    });
  }

  const input = await readValidatedBody(
    event,
    CreateFaqInputSchema,
    'اطلاعات ویرایش سوال معتبر نیست.',
  );

  await db.transaction(async (tx) => {
    await lockOptionForUpdate('site_faq', tx);
    const current = await getFaqsFromDb(tx);
    const exists = current.some((f) => f.id === id);

    if (!exists) {
      throw createError({
        statusCode: 404,
        statusMessage: 'سوال مورد نظر یافت نشد.',
      });
    }

    const updated = current.map((f) =>
      f.id === id
        ? {
            id: f.id,
            question: input.question,
            answer: input.answer,
          }
        : f,
    );

    await saveFaqsToDb(updated, tx);
  });

  return {
    success: true,
    message: 'سوال متداول با موفقیت ویرایش شد.',
    faq: {
      id,
      question: input.question,
      answer: input.answer,
    },
  };
});
