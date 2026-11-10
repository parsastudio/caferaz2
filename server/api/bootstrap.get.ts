import { and, asc, desc, eq, isNull } from 'drizzle-orm';
import { createError, setHeader } from 'h3';
import { db } from '../db';
import { comments, coupons, pricing, products } from '../db/schema';
import {
  getFaqsFromDb,
  getLastRoastDateFromDb,
  getSiteContentFromDb,
  getTehranDeliveryFeeFromDb,
} from '../utils/options-repository';
import { toProductDto, toPublicCouponDto } from '../utils/dto-mappers';
import { resolveGlobalStatusBarData } from '../utils/auth-status';
import { buildCommentTree } from '~/core/comment-tree';
import { getTehranTodayString } from '~/core/jalali';
import type { BootstrapPayload } from '~/domain/bootstrap.schema';
import type { PublicCouponDto } from '~/domain/coupon.schema';

export default defineEventHandler(async (event): Promise<BootstrapPayload> => {
  setHeader(event, 'Cache-Control', 'no-store, must-revalidate');

  const [productRow] = await db
    .select()
    .from(products)
    .where(and(isNull(products.deletedAt), eq(products.isActive, true)))
    .orderBy(asc(products.createdAt))
    .limit(1);

  if (!productRow) {
    throw createError({
      statusCode: 404,
      statusMessage: 'هیچ محصول فعالی در سیستم یافت نشد.',
    });
  }

  const [
    pricingRows,
    tehranDeliveryFee,
    lastRoastDate,
    rawComments,
    rawCoupons,
    siteContent,
    faqs,
    authStatus,
  ] = await Promise.all([
    db
      .select()
      .from(pricing)
      .where(eq(pricing.productId, productRow.id))
      .limit(1),
    getTehranDeliveryFeeFromDb(),
    getLastRoastDateFromDb(),
    db
      .select()
      .from(comments)
      .where(
        and(
          eq(comments.productId, productRow.id),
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

  const productDto = toProductDto(
    productRow,
    pricingRows[0] ?? null,
    tehranDeliveryFee,
    lastRoastDate,
  );

  const publicCoupons: PublicCouponDto[] = rawCoupons
    .map(toPublicCouponDto)
    .filter((c): c is PublicCouponDto => c !== null);

  const commentTree = buildCommentTree(rawComments);

  return {
    product: productDto,
    comments: commentTree,
    activeCoupons: publicCoupons,
    siteContent,
    faqs,
    serverTodayStr: getTehranTodayString(),
    authStatus,
  };
});
