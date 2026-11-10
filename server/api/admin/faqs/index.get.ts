import { setHeader } from 'h3';
import { requireAdminAuth } from '../../../utils/session';
import { getFaqsFromDb } from '../../../utils/options-repository';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const faqs = await getFaqsFromDb();
  return { faqs };
});
