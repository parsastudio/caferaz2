import { z } from 'zod';

export const DEFAULT_FREE_SHIPPING_ENABLED = false;
export const DEFAULT_FREE_SHIPPING_MIN_AMOUNT = 2_000_000;
export const POSTPAID_SHIPPING_LABEL = 'پس‌کرایه (تیپاکس)';
export const FREE_SHIPPING_LABEL = 'رایگان';
const MAX_SAFE_AMOUNT_INT = 2_000_000_000;

export const ShippingConfigSchema = z.object({
  freeShippingEnabled: z.boolean().default(DEFAULT_FREE_SHIPPING_ENABLED),
  freeShippingMinAmount: z
    .number()
    .int('حداقل مبلغ ارسال رایگان باید عدد صحیح باشد.')
    .min(0, 'حداقل مبلغ ارسال رایگان نمی‌تواند منفی باشد.')
    .max(MAX_SAFE_AMOUNT_INT, 'حداقل مبلغ ارسال رایگان بیش از حد مجاز است.')
    .default(DEFAULT_FREE_SHIPPING_MIN_AMOUNT),
});

export type ShippingConfig = z.infer<typeof ShippingConfigSchema>;
