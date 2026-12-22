import { z } from 'zod';
import {
  NormalizedStringSchema,
  NormalizedMultilineStringSchema,
  IranianPhoneSchema,
  OtpCodeSchema,
  RoastInfoSchema,
} from './shared.schema';
import {
  DEFAULT_TEHRAN_DELIVERY_FEE,
  DEFAULT_OTHER_CITIES_DELIVERY_FEE,
} from './shipping.schema';

export const OrderStatusSchema = z.enum([
  'unreviewed',
  'pending',
  'completed',
  'cancelled',
]);

export const OrderItemTypeSchema = z.enum(['custom_blend', 'standard_sku']);
export const DeliveryDestinationSchema = z.enum(['tehran', 'other']);
export const PaymentMethodSchema = z.enum(['cod', 'online']);
export const PaymentStatusSchema = z.enum(['cod', 'unpaid', 'paid']);
export const CheckoutStepSchema = z.enum(['user_info', 'shipping', 'otp', 'success']);
export const OtpPurposeSchema = z.enum(['login', 'checkout']);

export const OrderPackageItemInputSchema = z.object({
  weightGrams: z
    .number()
    .int()
    .min(100, 'حداقل وزن هر بسته قهوه ۱۰۰ گرم است.')
    .max(50000),
  quantity: z.number().int().min(1, 'تعداد بسته باید حداقل ۱ عدد باشد.').max(500),
  blend: NormalizedStringSchema.pipe(
    z.string().min(1, 'انتخاب ترکیب دانه‌ها الزامی است.'),
  ),
  grind: NormalizedStringSchema.pipe(
    z.string().min(1, 'انتخاب نوع آسیاب الزامی است.'),
  ),
});

export const OrderItemDtoSchema = z.object({
  itemType: OrderItemTypeSchema.default('custom_blend'),
  sectionId: z.string().nullable().optional(),
  catalogItemId: z.string().nullable().optional(),
  itemTitle: z.string().default(''),
  unitLabel: z.string().nullable().optional(),
  weightGrams: z.number().int().default(0),
  quantity: z.number().int().min(1),
  blend: z.string().default(''),
  grind: z.string().default(''),
  arabicaPctSnapshot: z.number().int().min(0).max(100).nullable().optional(),
  robustaPctSnapshot: z.number().int().min(0).max(100).nullable().optional(),
  unitPrice: z.number().int().min(0).default(0),
  lineTotal: z.number().int().min(0).default(0),
});

export const CartOrderLineCustomBlendSchema = z.object({
  itemType: z.literal('custom_blend'),
  productId: z.string().min(1, 'شناسه محصول اسپرسو نامعتبر است.'),
  blendOptionId: z.string().min(1).optional(),
  grindOptionId: z.string().min(1).optional(),
  weightGrams: z
    .number()
    .int()
    .min(100, 'حداقل وزن بسته قهوه ۱۰۰ گرم است.')
    .max(50000),
  quantity: z
    .number()
    .int()
    .min(1, 'تعداد بسته باید حداقل ۱ عدد باشد.')
    .max(500),
  blend: NormalizedStringSchema.pipe(z.string().min(1)).optional(),
  grind: NormalizedStringSchema.pipe(z.string().min(1)).optional(),
});

export const CartOrderLineStandardSkuSchema = z.object({
  itemType: z.literal('standard_sku'),
  catalogItemId: z.string().min(1, 'شناسه محصول بسته‌ای نامعتبر است.'),
  quantity: z
    .number()
    .int()
    .min(1, 'تعداد سفارش باید حداقل ۱ عدد باشد.')
    .max(500),
});

export const CartOrderLineInputSchema = z.discriminatedUnion('itemType', [
  CartOrderLineCustomBlendSchema,
  CartOrderLineStandardSkuSchema,
]);

export const CustomizerDraftPackSchema = OrderPackageItemInputSchema.extend({
  id: z.string(),
});

export const CheckoutSessionDataSchema = z.object({
  productId: z.string(),
  items: z.array(OrderPackageItemInputSchema).min(1),
  selectedWeight: z.number().int().min(100),
  selectedBlend: z.string(),
  selectedGrind: z.string(),
  quantity: z.number().int().min(1),
  finalPrice: z.number().int().min(0),
  basePrice: z.number().int().min(0),
  directDiscountAmount: z.number().int().min(0),
  conditionalDiscountAmount: z.number().int().min(0),
  tehranDeliveryFee: z.number().int().min(0).default(DEFAULT_TEHRAN_DELIVERY_FEE),
  otherCitiesDeliveryFee: z.number().int().min(0).default(DEFAULT_OTHER_CITIES_DELIVERY_FEE),
  roastInfo: RoastInfoSchema.nullable().optional(),
});

const IRAN_POSTAL_CODE_REGEX = /^[0-9]{10}$/;

export const CheckoutFormValuesSchema = z
  .object({
    firstName: NormalizedStringSchema.pipe(
      z
        .string()
        .min(2, 'نام باید حداقل ۲ حرف باشد')
        .max(50, 'نام بیش از حد طولانی است'),
    ),
    lastName: NormalizedStringSchema.pipe(
      z
        .string()
        .min(2, 'نام خانوادگی باید حداقل ۲ حرف باشد')
        .max(50, 'نام خانوادگی بیش از حد طولانی است'),
    ),
    phone: IranianPhoneSchema,
    destination: DeliveryDestinationSchema.default('tehran'),
    postalCode: NormalizedStringSchema.optional(),
    paymentMethod: PaymentMethodSchema.default('cod'),
    shippingAddress: NormalizedMultilineStringSchema.pipe(
      z
        .string()
        .min(10, 'لطفاً آدرس دقیق خود را (حداقل ۱۰ کاراکتر) وارد کنید')
        .max(500, 'آدرس بیش از حد طولانی است'),
    ),
    otp: z
      .string()
      .optional()
      .refine((val) => !val || (val.length === 4 && /^[0-9]{4}$/.test(val)), {
        message: 'کد تایید ۴ رقمی عددی را به درستی وارد کنید',
      }),
  })
  .superRefine((data, ctx) => {
    if (data.destination === 'other') {
      const code = (data.postalCode || '').trim();
      if (!IRAN_POSTAL_CODE_REGEX.test(code)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'برای ارسال با پست پیشتاز، کد پستی دقیق ۱۰ رقمی الزامی است.',
          path: ['postalCode'],
        });
      }
    }
  });

export const CreateOrderPayloadSchema = z
  .object({
    cartItems: z
      .array(CartOrderLineInputSchema)
      .min(1, 'سبد خرید نمی‌تواند خالی باشد.')
      .max(40, 'حداکثر ۴۰ ردیف متفاوت در هر سفارش مجاز است.')
      .optional(),
    productId: z.string().min(1, 'شناسه کالا نامعتبر است.').optional(),
    items: z
      .array(OrderPackageItemInputSchema)
      .min(1)
      .max(20, 'حداکثر ۲۰ بسته متفاوت در هر سفارش مجاز است.')
      .optional(),
    weightGrams: z
      .number()
      .int()
      .min(100, 'حداقل وزن سفارش ۱۰۰ گرم است.')
      .max(50000)
      .optional(),
    quantity: z
      .number()
      .int()
      .min(1, 'تعداد بسته‌ها باید حداقل ۱ عدد باشد.')
      .max(500)
      .optional(),
    blend: NormalizedStringSchema.pipe(z.string().min(1)).optional(),
    grind: NormalizedStringSchema.pipe(z.string().min(1)).optional(),
    customerName: NormalizedStringSchema.pipe(
      z
        .string()
        .min(2, 'نام و نام خانوادگی باید حداقل ۲ کاراکتر باشد.')
        .max(120, 'نام وارد شده بیش از حد طولانی است.'),
    ),
    customerPhone: IranianPhoneSchema,
    customerAddress: NormalizedMultilineStringSchema.pipe(
      z
        .string()
        .min(10, 'آدرس محل تحویل باید حداقل ۱۰ کاراکتر باشد.')
        .max(500, 'آدرس وارد شده بیش از حد طولانی است.'),
    ),
    destination: DeliveryDestinationSchema.default('tehran'),
    postalCode: NormalizedStringSchema.optional(),
    paymentMethod: PaymentMethodSchema.default('cod'),
    otp: z.preprocess(
      (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
      OtpCodeSchema.optional(),
    ),
    appliedCouponCode: NormalizedStringSchema.nullable().optional(),
    idempotencyKey: NormalizedStringSchema.pipe(z.string().max(128))
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.destination === 'other') {
      const code = (data.postalCode || '').trim();
      if (!IRAN_POSTAL_CODE_REGEX.test(code)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'برای ارسال با پست پیشتاز، کد پستی دقیق ۱۰ رقمی الزامی است.',
          path: ['postalCode'],
        });
      }
    }
  });

export const OrderDtoSchema = z.object({
  id: z.string(),
  productId: z.string(),
  items: z.array(OrderItemDtoSchema).default([]),
  weightGrams: z.number().int(),
  quantity: z.number().int(),
  blend: z.string().optional(),
  grind: z.string().optional(),
  grindType: z.string(),
  finalPrice: z.number().int(),
  shippingFee: z.number().int().default(0),
  destination: DeliveryDestinationSchema.default('tehran'),
  paymentMethod: PaymentMethodSchema.default('cod'),
  paymentStatus: PaymentStatusSchema.default('unpaid'),
  postalCode: z.string().nullable().optional(),
  customerName: z.string(),
  customerPhone: z.string(),
  customerAddress: z.string(),
  createdAt: z.string(),
  status: OrderStatusSchema,
});

export type OrderStatus = z.infer<typeof OrderStatusSchema>;
export type OrderItemType = z.infer<typeof OrderItemTypeSchema>;
export type DeliveryDestination = z.infer<typeof DeliveryDestinationSchema>;
export type OrderPackageItemInput = z.infer<typeof OrderPackageItemInputSchema>;
export type OrderItemDto = z.infer<typeof OrderItemDtoSchema>;
export type CartOrderLineInput = z.infer<typeof CartOrderLineInputSchema>;
export type CustomizerDraftPack = z.infer<typeof CustomizerDraftPackSchema>;
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;
export type CheckoutStep = z.infer<typeof CheckoutStepSchema>;
export type OtpPurpose = z.infer<typeof OtpPurposeSchema>;
export type CheckoutSessionData = z.infer<typeof CheckoutSessionDataSchema>;
export type CheckoutFormValues = z.infer<typeof CheckoutFormValuesSchema>;
export type CreateOrderPayload = z.infer<typeof CreateOrderPayloadSchema>;
export type OrderDto = z.infer<typeof OrderDtoSchema>;
