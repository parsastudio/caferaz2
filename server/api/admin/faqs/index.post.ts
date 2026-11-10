import { createError, readBody } from 'h3';
import { generateId } from '../../../utils/crypto';
import { requireAdminAuth } from '../../../utils/session';
import {
  getFaqsFromDb,
  saveFaqsToDb,
} from '../../../utils/options-repository';
import { CreateFaqInputSchema, type FaqItem } from '~/domain/faq.schema';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

  const body = await readBody(event);
  const parsed = CreateFaqInputSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage:
        parsed.error.issues[0]?.message || 'اطلاعات سوال متداول معتبر نیست.',
    });
  }

  const current = await getFaqsFromDb();
  const newFaq: FaqItem = {
    id: generateId('faq'),
    question: parsed.data.question,
    answer: parsed.data.answer,
  };

  const updated = [...current, newFaq];
  await saveFaqsToDb(updated);

  return {
    success: true,
    message: 'سوال متداول جدید با موفقیت افزوده شد.',
    faq: newFaq,
  };
});
