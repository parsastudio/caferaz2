import { createError, getRouterParam, readBody } from 'h3';
import { requireAdminAuth } from '../../../utils/session';
import {
  getFaqsFromDb,
  saveFaqsToDb,
} from '../../../utils/options-repository';
import { UpdateFaqInputSchema } from '~/domain/faq.schema';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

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

  const current = await getFaqsFromDb();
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

  await saveFaqsToDb(updated);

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
