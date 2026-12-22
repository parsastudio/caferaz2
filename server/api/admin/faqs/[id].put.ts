export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  const body = await readBody(event);

  const parsed = UpdateFaqInputSchema.safeParse({
    id,
    question: body?.question,
    answer: body?.answer,
  });

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage:
        parsed.error.issues[0]?.message || 'اطلاعات ویرایش سوال معتبر نیست.',
    });
  }

  await db.transaction(async (tx) => {
    await lockOptionForUpdate('site_faq', tx);
    const current = await getFaqsFromDb(tx);
    const exists = current.some((f) => f.id === parsed.data.id);

    if (!exists) {
      throw createError({
        statusCode: 404,
        statusMessage: 'سوال مورد نظر یافت نشد.',
      });
    }

    const updated = current.map((f) =>
      f.id === parsed.data.id
        ? {
            id: f.id,
            question: parsed.data.question,
            answer: parsed.data.answer,
          }
        : f,
    );

    await saveFaqsToDb(updated, tx);
  });

  return {
    success: true,
    message: 'سوال متداول با موفقیت ویرایش شد.',
    faq: {
      id: parsed.data.id,
      question: parsed.data.question,
      answer: parsed.data.answer,
    },
  };
});
