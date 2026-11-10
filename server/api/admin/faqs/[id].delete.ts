import { createError, getRouterParam } from 'h3';
import { requireAdminAuth } from '../../../utils/session';
import {
  getFaqsFromDb,
  saveFaqsToDb,
} from '../../../utils/options-repository';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه سوال نامعتبر است.',
    });
  }

  const current = await getFaqsFromDb();
  const filtered = current.filter((f) => f.id !== id);
  await saveFaqsToDb(filtered);

  return {
    success: true,
    message: 'سوال متداول با موفقیت حذف گردید.',
  };
});
