import { desc, eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const mainProduct = await getActiveMainProduct();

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
    comments: buildCommentTree(rows, { keepOrphans: true }),
  };
});
