import { desc, eq, sql } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const query = getQuery(event);
  const limit = Math.min(500, Math.max(1, Number(query.limit) || 200));
  const offset = Math.max(0, Number(query.offset) || 0);

  const mainProduct = await getActiveMainProduct();

  if (!mainProduct) {
    return {
      productId: '',
      comments: [],
      total: 0,
    };
  }

  const [rows, totalRow] = await Promise.all([
    db
      .select({
        id: comments.id,
        productId: comments.productId,
        firstName: comments.firstName,
        rating: comments.rating,
        commentText: comments.commentText,
        createdAt: comments.createdAt,
        status: comments.status,
        parentCommentId: comments.parentCommentId,
      })
      .from(comments)
      .where(eq(comments.productId, mainProduct.id))
      .orderBy(desc(comments.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(comments)
      .where(eq(comments.productId, mainProduct.id)),
  ]);

  return {
    productId: mainProduct.id,
    comments: buildCommentTree(rows, { keepOrphans: true }),
    total: totalRow[0]?.count ?? rows.length,
  };
});
