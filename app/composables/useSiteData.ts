import {
  DEFAULT_SITE_CONTENT,
  type SiteContent,
} from '~/domain/content.schema';
import { DEFAULT_FAQS, type FaqItem } from '~/domain/faq.schema';
import type { ProductDto } from '~/domain/product.schema';
import type { PublicCouponDto } from '~/domain/coupon.schema';
import type { CommentDto } from '~/domain/comment.schema';
import type { BootstrapPayload } from '~/domain/bootstrap.schema';
import { getTehranTodayString } from '~/core/jalali';
import {
  insertCommentReply,
  removeCommentFromTree,
  replaceCommentInTree,
} from '~/core/comment-tree';

export function useSiteData() {
  const siteContent = useState<SiteContent>(
    'caferaz_site_content',
    () => DEFAULT_SITE_CONTENT,
  );
  const faqs = useState<FaqItem[]>('caferaz_faqs', () => DEFAULT_FAQS);
  const mainProduct = useState<ProductDto | null>(
    'caferaz_main_product',
    () => null,
  );
  const activeCoupons = useState<PublicCouponDto[]>(
    'caferaz_public_coupons',
    () => [],
  );
  const comments = useState<CommentDto[]>('caferaz_product_comments', () => []);
  const serverTodayStr = useState<string>('caferaz_server_today', () =>
    getTehranTodayString(),
  );

  function hydrateFromBootstrap(payload: BootstrapPayload) {
    siteContent.value = payload.siteContent;
    faqs.value = payload.faqs;
    mainProduct.value = payload.product;
    activeCoupons.value = payload.activeCoupons;
    comments.value = payload.comments;
    serverTodayStr.value = payload.serverTodayStr;
  }

  function addOptimisticComment(newComment: CommentDto) {
    if (newComment.parentCommentId) {
      comments.value = insertCommentReply(
        comments.value,
        newComment.parentCommentId,
        newComment,
      );
    } else {
      comments.value = [newComment, ...comments.value];
    }
  }

  function replaceOptimisticComment(tempId: string, savedComment: CommentDto) {
    comments.value = replaceCommentInTree(comments.value, tempId, savedComment);
  }

  function removeOptimisticComment(tempId: string) {
    comments.value = removeCommentFromTree(comments.value, tempId);
  }

  return {
    siteContent,
    faqs,
    mainProduct,
    activeCoupons,
    comments,
    serverTodayStr,
    hydrateFromBootstrap,
    addOptimisticComment,
    replaceOptimisticComment,
    removeOptimisticComment,
  };
}
