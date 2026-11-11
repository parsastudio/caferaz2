import { z } from 'zod';
import { ProductDtoSchema } from './product.schema';
import { CommentDtoSchema } from './comment.schema';
import { PublicCouponDtoSchema } from './coupon.schema';
import { SiteContentSchema } from './content.schema';
import { FaqItemSchema } from './faq.schema';
import { GlobalStatusBarDataSchema } from './auth.schema';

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
