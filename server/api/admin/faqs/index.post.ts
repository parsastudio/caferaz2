export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const input = await readValidatedBody(
    event,
    CreateFaqInputSchema,
    'اطلاعات سوال متداول معتبر نیست.',
  );

  const current = await getFaqsFromDb();
  const newFaq: FaqItem = {
    id: generateId('faq'),
    question: input.question,
    answer: input.answer,
  };

  const updated = [...current, newFaq];
  await saveFaqsToDb(updated);

  return {
    success: true,
    message: 'سوال متداول جدید با موفقیت افزوده شد.',
    faq: newFaq,
  };
});
