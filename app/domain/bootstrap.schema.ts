import { z } from 'zod';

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
