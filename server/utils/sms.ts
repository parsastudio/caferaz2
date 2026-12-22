async function requestSmsGateway(
  url: string,
  options: RequestInit,
  fallbackError: string,
): Promise<{ ok: boolean; data?: unknown; error?: string }> {
  const method = (options.method || 'GET').toUpperCase();
  const baseHeaders: Record<string, string> =
    method === 'GET' ? {} : { 'Content-Type': 'application/json' };

  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(6000),
    headers: {
      ...baseHeaders,
      ...options.headers,
    },
  });

  if (!response.ok) {
    console.error(`[SMS] Gateway HTTP ${response.status}`);
    return { ok: false, error: fallbackError };
  }

  const data = await response.json().catch(() => null);
  return { ok: true, data };
}

function isIppanelSuccess(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false;
  const payload = data as {
    status?: string | number;
    code?: string | number;
    data?: unknown;
  };
  if (typeof payload.status === 'string' && payload.status.toUpperCase() === 'OK') {
    return true;
  }
  if (payload.code === 'OK' || payload.code === 200 || payload.code === 0) {
    return true;
  }
  return Boolean(payload.data && !('error' in payload));
}

export async function sendOtpSms(
  phone: string,
  token: string,
): Promise<SmsSendResult> {
  const {
    smsApiKey: apiKey,
    smsSender: sender,
    smsPatternCode: patternCode,
    smsProvider: provider,
  } = resolveServerConfig();

  if (process.env.NODE_ENV !== 'production') {
    console.info(`[DEV SMS] OTP for ${phone}: ${token}`);
    return { success: true };
  }

  if (!apiKey) {
    console.error('[SMS] SMS_API_KEY is not configured in production.');
    return {
      success: false,
      error: 'سرویس ارسال پیامک در سرور پیکربندی نشده است.',
    };
  }

  try {
    if (provider === 'kavenegar') {
      const params = new URLSearchParams({
        receptor: phone,
        token,
        template: patternCode || 'verify',
      });
      const url = `https://api.kavenegar.com/v1/${encodeURIComponent(apiKey)}/verify/lookup.json?${params.toString()}`;
      const res = await requestSmsGateway(
        url,
        { method: 'GET' },
        'خطا در استعلام وب‌سرویس کاوه‌نگار.',
      );

      if (!res.ok) return { success: false, error: res.error };

      const data = res.data as { return?: { status?: number } } | null;
      if (data?.return?.status === 200) {
        return { success: true };
      }
      console.error('[SMS] Kavenegar returned non-200 status.');
      return { success: false, error: 'عدم تایید ارسال از سمت درگاه پیامک.' };
    }

    if (provider === 'ippanel' || provider === 'farazsms') {
      const res = await requestSmsGateway(
        'https://api2.ippanel.com/api/v1/sms/pattern/normal/send',
        {
          method: 'POST',
          headers: { apikey: apiKey },
          body: JSON.stringify({
            code: patternCode,
            sender: sender || '+983000505',
            recipient: phone,
            variable: { code: token },
          }),
        },
        'خطا در ارسال پیامک الگو.',
      );

      if (!res.ok) return { success: false, error: res.error };
      if (!isIppanelSuccess(res.data)) {
        console.error('[SMS] IPPanel pattern response rejected.');
        return { success: false, error: 'عدم تایید ارسال از سمت درگاه پیامک.' };
      }
      return { success: true };
    }

    if (provider === 'ippanel_direct') {
      const res = await requestSmsGateway(
        'https://api2.ippanel.com/api/v1/sms/send/webservice/single',
        {
          method: 'POST',
          headers: { apikey: apiKey },
          body: JSON.stringify({
            recipient: [phone],
            sender,
            message: `کد تایید ورود و ثبت سفارش کافه راز: ${token}`,
          }),
        },
        'خطا در ارسال پیامک مستقیم.',
      );

      if (!res.ok) return { success: false, error: res.error };
      if (!isIppanelSuccess(res.data)) {
        console.error('[SMS] IPPanel direct response rejected.');
        return { success: false, error: 'عدم تایید ارسال از سمت درگاه پیامک.' };
      }
      return { success: true };
    }

    console.error(`[SMS] Unknown SMS_PROVIDER configured: ${provider}`);
    return {
      success: false,
      error: 'پیکربندی سرویس پیامک نامعتبر است.',
    };
  } catch (err) {
    console.error(
      '[SMS] Gateway request failed:',
      err instanceof Error ? err.message : 'unknown error',
    );
    return {
      success: false,
      error: 'ارتباط با مرکز ارسال پیامک برقرار نشد.',
    };
  }
}
