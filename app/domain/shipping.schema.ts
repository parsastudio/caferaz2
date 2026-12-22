import { z } from 'zod';

export const DEFAULT_TEHRAN_DELIVERY_FEE = 100000;
export const DEFAULT_OTHER_CITIES_DELIVERY_FEE = 200000;
const MAX_SAFE_FEE_INT = 2_000_000_000;

export const ShippingConfigSchema = z.object({
  tehranDeliveryFee: z
    .number()
    .int('هزینه ارسال تهران باید عدد صحیح باشد.')
    .min(0, 'هزینه ارسال تهران نمی‌تواند منفی باشد.')
    .max(MAX_SAFE_FEE_INT, 'هزینه ارسال تهران بیش از حد مجاز است.'),
  otherCitiesDeliveryFee: z
    .number()
    .int('هزینه ارسال سایر شهرها باید عدد صحیح باشد.')
    .min(0, 'هزینه ارسال سایر شهرها نمی‌تواند منفی باشد.')
    .max(MAX_SAFE_FEE_INT, 'هزینه ارسال سایر شهرها بیش از حد مجاز است.'),
});

export type ShippingConfig = z.infer<typeof ShippingConfigSchema>;
