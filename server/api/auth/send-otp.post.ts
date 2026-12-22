export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(
    event,
    SendOtpInputSchema,
    'شماره همراه یا توکن امنیتی نامعتبر است.',
  );

  // تله Honeypot برای مسدودسازی خاموش ربات‌ها
  if (input.honeypot && input.honeypot.trim().length > 0) {
    return {
      success: true,
      message: 'کد تایید با موفقیت ارسال شد.',
    };
  }

  const isValidTiming = verifyFormToken(input.formToken, 'otp_challenge', 1000);
  if (!isValidTiming) {
    throw createError({
      statusCode: 400,
      statusMessage:
        'درخواست نامعتبر یا منقضی شده است. لطفاً دوباره تلاش فرمایید.',
    });
  }

  const ip = getClientIp(event);
  const otpResult = await issueOtpCode(input.phone, ip);

  if (!otpResult.success) {
    throw createError({
      statusCode: otpResult.statusCode || 429,
      statusMessage: otpResult.error || 'خطا در ارسال کد تایید پیامکی.',
    });
  }

  return {
    success: true,
    message: otpResult.message || 'کد تایید با موفقیت ارسال شد.',
  };
});
