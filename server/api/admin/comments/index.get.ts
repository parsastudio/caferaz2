import { and, asc, desc, eq, isNull } from 'drizzle-orm';
import { setHeader } from 'h3';
import { db } from '../../../db';
import { comments, products } from '../../../db/schema';
import { requireAdminAuth } from '../../../utils/session';
import { buildCommentTree } from '~/core/comment-tree';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const [mainProduct] = await db
    .select()
    .from(products)
    .where(and(isNull(products.deletedAt), eq(products.isActive, true)))
    .orderBy(asc(products.createdAt))
    .limit(1);

  if (!mainProduct) {
    return {
      productId: '',
      comments: [],
    };
  }

  const rows = await db
    .select()
    .from(comments)
    .where(eq(comments.productId, mainProduct.id))
    .orderBy(desc(comments.createdAt));

  return {
    productId: mainProduct.id,
    comments: buildCommentTree(rows),
  };
});
