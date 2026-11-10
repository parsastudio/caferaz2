import { and, asc, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const [siteContent, productRows] = await Promise.all([
    getSiteContentFromDb(),
    db
      .select({
        id: products.id,
        name: products.name,
        description: products.description,
      })
      .from(products)
      .where(and(isNull(products.deletedAt), eq(products.isActive, true)))
      .orderBy(asc(products.createdAt))
      .limit(1),
  ]);

  return {
    siteContent,
    product: productRows[0] ?? null,
  };
});
