async function requestSmsGateway(
  url: string,
  options: RequestInit,
  fallbackError: string,
): Promise<{ ok: boolean; data?: unknown; error?: string }> {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(6000),
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    return { ok: false, error: fallbackError };
  }

  const data = await response.json().catch(() => null);
  return { ok: true, data };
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

  if (process.env.NODE_ENV !== 'production' || !apiKey) {
    return { success: true };
  }

  try {
    if (provider === 'kavenegar') {
      const template = patternCode || 'verify';
      const url = `https://api.kavenegar.com/v1/${apiKey}/verify/lookup.json?receptor=${phone}&token=${token}&template=${template}`;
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

      return res.ok ? { success: true } : { success: false, error: res.error };
    }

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

    return res.ok ? { success: true } : { success: false, error: res.error };
  } catch {
    return {
      success: false,
      error: 'ارتباط با مرکز ارسال پیامک برقرار نشد.',
    };
  }
}
