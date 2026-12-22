import { z } from 'zod';
import { ProductDtoSchema } from './product.schema';
import { CommentDtoSchema } from './comment.schema';
import { PublicCouponDtoSchema } from './coupon.schema';
import { SiteContentSchema } from './content.schema';
import { FaqItemSchema } from './faq.schema';
import { GlobalStatusBarDataSchema } from './auth.schema';
import { StoreSectionDtoSchema } from './section.schema';
import { EspressoConfigDtoSchema } from './espresso.schema';
import { CatalogItemDtoSchema } from './catalog.schema';
import { ShippingConfigSchema } from './shipping.schema';

export const BootstrapPayloadSchema = z.object({
  product: ProductDtoSchema,
  sections: z.array(StoreSectionDtoSchema).optional(),
  espressoConfig: EspressoConfigDtoSchema.optional(),
  featuredItems: z.array(CatalogItemDtoSchema).optional(),
  shipping: ShippingConfigSchema.optional(),
  comments: z.array(CommentDtoSchema),
  activeCoupons: z.array(PublicCouponDtoSchema),
  siteContent: SiteContentSchema,
  faqs: z.array(FaqItemSchema),
  serverTodayStr: z.string(),
  authStatus: GlobalStatusBarDataSchema,
});

export type BootstrapPayload = z.infer<typeof BootstrapPayloadSchema>;
