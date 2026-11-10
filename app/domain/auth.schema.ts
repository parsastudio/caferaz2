import { z } from 'zod';
import {
  IranianPhoneSchema,
  OtpCodeSchema,
  NormalizedStringSchema,
  NormalizedMultilineStringSchema,
} from '~/domain/shared.schema';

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
});

export const AdminLoginInputSchema = z.object({
  username: NormalizedStringSchema.pipe(z.string().min(1, 'نام کاربری الزامی است.')),
  password: z.string().min(1, 'رمز عبور الزامی است.'),
});

export const UpdateAdminPasswordInputSchema = z.object({
  oldPass: z.string().min(1, 'رمز عبور فعلی الزامی است.'),
  newPass: z.string().min(6, 'رمز عبور جدید باید حداقل ۶ کاراکتر باشد.'),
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
  otp: OtpCodeSchema,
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
export type AdminLoginInput = z.infer<typeof AdminLoginInputSchema>;
export type UpdateAdminPasswordInput = z.infer<typeof UpdateAdminPasswordInputSchema>;
export type CheckPhoneInput = z.infer<typeof CheckPhoneInputSchema>;
export type CheckPhoneResponse = z.infer<typeof CheckPhoneResponseSchema>;
export type SendOtpInput = z.infer<typeof SendOtpInputSchema>;
export type LoginUserWithOtpInput = z.infer<typeof LoginUserWithOtpInputSchema>;
export type RegisterUserInput = z.infer<typeof RegisterUserInputSchema>;
export type GlobalStatusBarData = z.infer<typeof GlobalStatusBarDataSchema>;
