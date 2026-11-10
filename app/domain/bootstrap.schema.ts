import { z } from 'zod';
import { ProductDtoSchema } from '~/domain/product.schema';
import { PublicCouponDtoSchema } from '~/domain/coupon.schema';
import { CommentDtoSchema } from '~/domain/comment.schema';
import { SiteContentSchema } from '~/domain/content.schema';
import { FaqItemSchema } from '~/domain/faq.schema';
import { GlobalStatusBarDataSchema } from '~/domain/auth.schema';

export const BootstrapPayloadSchema = z.object({
  product: ProductDtoSchema,
  comments: z.array(CommentDtoSchema),
  activeCoupons: z.array(PublicCouponDtoSchema),
  siteContent: SiteContentSchema,
  faqs: z.array(FaqItemSchema),
  serverTodayStr: z.string(),
  authStatus: GlobalStatusBarDataSchema,
});

export type BootstrapPayload = z.infer<typeof BootstrapPayloadSchema>;
