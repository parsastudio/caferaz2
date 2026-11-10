import { and, desc, eq } from 'drizzle-orm';
import { createError, getQuery, setHeader } from 'h3';
import { db } from '../../db';
import { comments } from '../../db/schema';
import { buildCommentTree } from '~/core/comment-tree';

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store');
  const query = getQuery(event);
  const productId =
    typeof query.productId === 'string' ? query.productId.trim() : '';

  if (!productId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه محصول معتبر نیست.',
    });
  }

  const rows = await db
    .select()
    .from(comments)
    .where(
      and(eq(comments.productId, productId), eq(comments.status, 'approved')),
    )
    .orderBy(desc(comments.createdAt));

  return {
    comments: buildCommentTree(rows),
  };
});
