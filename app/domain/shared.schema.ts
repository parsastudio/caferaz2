import { z } from 'zod';
import {
  normalizeTextInput,
  normalizeMultilineTextInput,
  normalizePhone,
  isValidIranianPhone,
} from '../core/normalizers';
import { parseJalaliString } from '../core/jalali';

export const NormalizedStringSchema = z.preprocess(
  (val) => (typeof val === 'string' ? normalizeTextInput(val) : val),
  z.string(),
);

export const NormalizedMultilineStringSchema = z.preprocess(
  (val) => (typeof val === 'string' ? normalizeMultilineTextInput(val) : val),
  z.string(),
);

export const IranianPhoneSchema = z.preprocess(
  (val) => (typeof val === 'string' ? normalizePhone(val) : val),
  z.string().refine(isValidIranianPhone, {
    message: 'لطفاً یک شماره موبایل معتبر (مانند ۰۹۱۲۳۴۵۶۷۸۹) وارد کنید.',
  }),
);

export const OptionalIranianPhoneSchema = z.preprocess(
  (val) => {
    if (val === null || val === undefined || val === '') return undefined;
    if (typeof val === 'string') {
      const cleaned = normalizePhone(val);
      return cleaned === '' ? undefined : cleaned;
    }
    return val;
  },
  z
    .string()
    .refine((val) => isValidIranianPhone(val), {
      message: 'لطفاً یک شماره موبایل معتبر (مانند ۰۹۱۲۳۴۵۶۷۸۹) وارد کنید.',
    })
    .optional(),
);

export const OtpCodeSchema = z.preprocess(
  (val) => (typeof val === 'string' ? normalizeTextInput(val).replace(/[^0-9]/g, '') : val),
  z
    .string()
    .length(4, 'کد تایید پیامکی باید دقیقاً ۴ رقم باشد.')
    .regex(/^[0-9]{4}$/, 'کد تایید پیامکی باید عددی باشد.'),
);

export const OptionalJalaliDateStringSchema = z.preprocess(
  (val) => (typeof val === 'string' ? normalizeTextInput(val) : val),
  z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val || val.trim() === '') return true;
        return parseJalaliString(val) !== null;
      },
      {
        message: 'فرمت تاریخ شمسی یا تعداد روزهای ماه نامعتبر است (مثال: 1405/04/11)',
      },
    ),
);

export const RoastInfoSchema = z.object({
  isFresh: z.boolean().default(true),
  daysAgo: z.number(),
  formattedDate: z.string(),
  freshnessLabel: z.string(),
});

export const RoastDateDisplayInfoSchema = RoastInfoSchema;

export const ToastTypeSchema = z.enum(['success', 'error', 'info']);

export const ToastItemSchema = z.object({
  id: z.string(),
  type: ToastTypeSchema,
  message: z.string(),
});

export type IranianPhone = z.infer<typeof IranianPhoneSchema>;
export type OtpCode = z.infer<typeof OtpCodeSchema>;
export type RoastInfo = z.infer<typeof RoastInfoSchema>;
export type RoastDateDisplayInfo = RoastInfo;
export type ToastType = z.infer<typeof ToastTypeSchema>;
export type ToastItem = z.infer<typeof ToastItemSchema>;
