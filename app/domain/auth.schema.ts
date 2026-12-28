import { z } from 'zod';
import {
  NormalizedStringSchema,
  NormalizedMultilineStringSchema,
  IranianPhoneSchema,
  OtpCodeSchema,
  OptionalJalaliDateStringSchema,
} from './shared.schema';

export const SessionScopeSchema = z.enum(['admin', 'user', 'form']);

export const SmsSendResultSchema = z.object({
  success: z.boolean(),
  error: z.string().optional(),
});

export const UserDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  createdAt: z.string(),
  address: z.string().optional(),
  birthDate: z.string().optional(),
});

export const AdminUserSummaryDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  birthDate: z.string().nullable(),
  address: z.string().nullable(),
  createdAt: z.string(),
  ordersCount: z.number().int().min(0),
  totalSpent: z.number().int().min(0),
  lastOrderAt: z.string().nullable(),
});

export const AdminLoginInputSchema = z.object({
  username: NormalizedStringSchema.pipe(
    z.string().min(1, 'نام کاربری الزامی است.').max(100, 'نام کاربری بیش از حد طولانی است.'),
  ),
  password: z
    .string()
    .min(1, 'رمز عبور الزامی است.')
    .max(128, 'رمز عبور بیش از حد طولانی است.'),
});

export const UpdateAdminPasswordInputSchema = z.object({
  oldPass: z
    .string()
    .min(1, 'رمز عبور فعلی الزامی است.')
    .max(128, 'رمز عبور فعلی بیش از حد طولانی است.'),
  newPass: z
    .string()
    .min(6, 'رمز عبور جدید باید حداقل ۶ کاراکتر باشد.')
    .max(128, 'رمز عبور جدید بیش از حد طولانی است.'),
});

export const CheckPhoneInputSchema = z.object({
  phone: IranianPhoneSchema,
});

export const CheckPhoneResponseSchema = z.object({
  registered: z.boolean(),
  user: UserDtoSchema.nullable().optional(),
});

export const SendOtpInputSchema = z.object({
  phone: IranianPhoneSchema,
  honeypot: z.string().optional(),
  formToken: z.string().min(1, 'توکن امنیتی معتبر نیست.'),
});

export const LoginUserWithOtpInputSchema = z.object({
  phone: IranianPhoneSchema,
  otp: OtpCodeSchema,
});

export const RegisterUserInputSchema = z.object({
  phone: IranianPhoneSchema,
  name: NormalizedStringSchema.pipe(
    z.string().min(2, 'نام و نام خانوادگی باید حداقل ۲ حرف باشد.').max(100),
  ),
  address: NormalizedMultilineStringSchema.pipe(
    z.string().min(5, 'آدرس باید حداقل ۵ کاراکتر باشد.').max(500),
  ),
  birthDate: OptionalJalaliDateStringSchema,
  otp: OtpCodeSchema,
});

export const VerifyPhoneForCheckoutInputSchema = z.object({
  phone: IranianPhoneSchema,
  otp: OtpCodeSchema,
  firstName: NormalizedStringSchema.optional(),
  lastName: NormalizedStringSchema.optional(),
  birthDate: OptionalJalaliDateStringSchema,
  isLoginMode: z.boolean().default(false),
});

export const GlobalStatusBarDataSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('none'),
  }),
  z.object({
    type: z.literal('admin'),
    data: z.object({
      monthSales: z.number(),
      pendingOrdersCount: z.number(),
      pendingCommentsCount: z.number(),
      activeCustomer: UserDtoSchema.nullable().optional(),
    }),
  }),
  z.object({
    type: z.literal('user'),
    data: z.object({
      user: UserDtoSchema,
      pendingUserOrdersCount: z.number(),
    }),
  }),
]);

export type SessionScope = z.infer<typeof SessionScopeSchema>;
export type SmsSendResult = z.infer<typeof SmsSendResultSchema>;
export type UserDto = z.infer<typeof UserDtoSchema>;
export type AdminUserSummaryDto = z.infer<typeof AdminUserSummaryDtoSchema>;
export type AdminLoginInput = z.infer<typeof AdminLoginInputSchema>;
export type UpdateAdminPasswordInput = z.infer<typeof UpdateAdminPasswordInputSchema>;
export type CheckPhoneInput = z.infer<typeof CheckPhoneInputSchema>;
export type CheckPhoneResponse = z.infer<typeof CheckPhoneResponseSchema>;
export type SendOtpInput = z.infer<typeof SendOtpInputSchema>;
export type LoginUserWithOtpInput = z.infer<typeof LoginUserWithOtpInputSchema>;
export type RegisterUserInput = z.infer<typeof RegisterUserInputSchema>;
export type VerifyPhoneForCheckoutInput = z.infer<
  typeof VerifyPhoneForCheckoutInputSchema
>;
export type GlobalStatusBarData = z.infer<typeof GlobalStatusBarDataSchema>;
