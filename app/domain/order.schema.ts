import { z } from 'zod';
import {
  IranianPhoneSchema,
  OtpCodeSchema,
  NormalizedStringSchema,
  NormalizedMultilineStringSchema,
  RoastInfoSchema,
} from '~/domain/shared.schema';

export const OrderStatusSchema = z.enum([
  'unreviewed',
  'pending',
  'completed',
  'cancelled',
]);

export const DeliveryDestinationSchema = z.enum(['tehran', 'other']);
export const TehranZoneSchema = z.enum(['piroozi', 'hakimieh', 'other_tehran']);
export const PaymentMethodSchema = z.enum(['cod', 'online']);
export const CheckoutStepSchema = z.enum(['user_info', 'shipping', 'otp', 'success']);
export const OtpPurposeSchema = z.enum(['login', 'checkout']);

export const CheckoutSessionDataSchema = z.object({
  productId: z.string(),
  selectedWeight: z.number().int().min(250),
  selectedBlend: z.string(),
  selectedGrind: z.string(),
  quantity: z.number().int().min(1),
  finalPrice: z.number().int().min(0),
  basePrice: z.number().int().min(0),
  directDiscountAmount: z.number().int().min(0),
  conditionalDiscountAmount: z.number().int().min(0),
  tehranDeliveryFee: z.number().int().min(0).default(70000),
  roastInfo: RoastInfoSchema.nullable().optional(),
});

export const CheckoutFormValuesSchema = z.object({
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
  tehranZone: TehranZoneSchema.default('piroozi'),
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
});

export const CreateOrderPayloadSchema = z.object({
  productId: z.string().min(1, 'شناسه کالا نامعتبر است.'),
  weightGrams: z.number().int().min(250, 'حداقل وزن سفارش ۲۵۰ گرم است.').max(50000),
  quantity: z.number().int().min(1, 'تعداد بسته‌ها باید حداقل ۱ عدد باشد.').max(500),
  blend: NormalizedStringSchema.pipe(z.string().min(1, 'انتخاب ترکیب دانه‌ها الزامی است.')),
  grind: NormalizedStringSchema.pipe(z.string().min(1, 'انتخاب نوع آسیاب الزامی است.')),
  customerName: NormalizedStringSchema.pipe(
    z
      .string()
      .min(2, 'نام و نام خانوادگی باید حداقل ۲ کاراکتر باشد.')
      .max(100, 'نام وارد شده بیش از حد طولانی است.'),
  ),
  customerPhone: IranianPhoneSchema,
  customerAddress: NormalizedMultilineStringSchema.pipe(
    z
      .string()
      .min(10, 'آدرس محل تحویل باید حداقل ۱۰ کاراکتر باشد.')
      .max(500, 'آدرس وارد شده بیش از حد طولانی است.'),
  ),
  destination: DeliveryDestinationSchema.default('tehran'),
  tehranZone: TehranZoneSchema.default('piroozi'),
  postalCode: NormalizedStringSchema.optional(),
  paymentMethod: PaymentMethodSchema.default('cod'),
  otp: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    OtpCodeSchema.optional(),
  ),
  appliedCouponCode: NormalizedStringSchema.nullable().optional(),
});

export const UpdateOrderStatusInputSchema = z.object({
  orderId: z.string().min(1, 'شناسه سفارش الزامی است.'),
  status: OrderStatusSchema,
});

export const OrderDtoSchema = z.object({
  id: z.string(),
  productId: z.string(),
  weightGrams: z.number().int(),
  quantity: z.number().int(),
  blend: z.string().optional(),
  grind: z.string().optional(),
  grindType: z.string(),
  finalPrice: z.number().int(),
  shippingFee: z.number().int().default(0),
  destination: DeliveryDestinationSchema.default('tehran'),
  tehranZone: TehranZoneSchema.nullable().optional(),
  paymentMethod: PaymentMethodSchema.default('cod'),
  postalCode: z.string().nullable().optional(),
  customerName: z.string(),
  customerPhone: z.string(),
  customerAddress: z.string(),
  createdAt: z.string(),
  status: OrderStatusSchema,
});

export type OrderStatus = z.infer<typeof OrderStatusSchema>;
export type DeliveryDestination = z.infer<typeof DeliveryDestinationSchema>;
export type TehranZone = z.infer<typeof TehranZoneSchema>;
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;
export type CheckoutStep = z.infer<typeof CheckoutStepSchema>;
export type OtpPurpose = z.infer<typeof OtpPurposeSchema>;
export type CheckoutSessionData = z.infer<typeof CheckoutSessionDataSchema>;
export type CheckoutFormValues = z.infer<typeof CheckoutFormValuesSchema>;
export type CreateOrderPayload = z.infer<typeof CreateOrderPayloadSchema>;
export type UpdateOrderStatusInput = z.infer<typeof UpdateOrderStatusInputSchema>;
export type OrderDto = z.infer<typeof OrderDtoSchema>;
