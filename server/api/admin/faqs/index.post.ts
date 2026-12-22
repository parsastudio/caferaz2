export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const input = await readValidatedBody(
    event,
    CreateFaqInputSchema,
    'اطلاعات سوال متداول معتبر نیست.',
  );

  const newFaq: FaqItem = {
    id: generateId('faq'),
    question: input.question,
    answer: input.answer,
  };

  await db.transaction(async (tx) => {
    await lockOptionForUpdate('site_faq', tx);
    const current = await getFaqsFromDb(tx);
    await saveFaqsToDb([...current, newFaq], tx);
  });

  return {
    success: true,
    message: 'سوال متداول جدید با موفقیت افزوده شد.',
    faq: newFaq,
  };
});
