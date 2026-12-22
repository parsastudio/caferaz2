import { and, desc, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event): Promise<BootstrapPayload> => {
  setHeader(event, 'Cache-Control', 'private, no-store');

  const productDto = await getFullProductDto();

  if (!productDto) {
    throw createError({
      statusCode: 404,
      statusMessage: 'هیچ محصول فعالی در سیستم یافت نشد.',
    });
  }

  const [
    sections,
    espressoConfig,
    featuredItems,
    shipping,
    rawComments,
    rawCoupons,
    siteContent,
    faqs,
    authStatus,
  ] = await Promise.all([
    getStoreSectionsFromDb(true),
    getEspressoConfigFromDb(productDto.id, { onlyActive: true }),
    getFeaturedCatalogItemsFromDb(),
    getShippingOptionsFromDb(),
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
      .where(
        and(
          eq(comments.productId, productDto.id),
          eq(comments.status, 'approved'),
        ),
      )
      .orderBy(desc(comments.createdAt)),
    db
      .select()
      .from(coupons)
      .where(and(isNull(coupons.deletedAt), eq(coupons.isActive, true))),
    getSiteContentFromDb(),
    getFaqsFromDb(),
    resolveGlobalStatusBarData(event),
  ]);

  const publicCoupons: PublicCouponDto[] = rawCoupons
    .map(toPublicCouponDto)
    .filter((c): c is PublicCouponDto => c !== null);

  const commentTree = buildCommentTree(rawComments);

  return {
    product: productDto,
    sections,
    espressoConfig,
    featuredItems,
    shipping,
    comments: commentTree,
    activeCoupons: publicCoupons,
    siteContent,
    faqs,
    serverTodayStr: getTehranTodayString(),
    authStatus,
  };
});
