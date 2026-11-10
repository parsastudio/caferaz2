import crypto from 'node:crypto';
import {
  getCookie,
  setCookie,
  deleteCookie,
  getRequestIP,
  createError,
  type H3Event,
} from 'h3';
import type { SessionScope } from '~/domain/auth.schema';

function getSessionSecret(): string {
  try {
    const config = useRuntimeConfig();
    if (config.sessionSecret) return config.sessionSecret;
  } catch {
    // Fallback outside Nitro context
  }
  const secret = process.env.SESSION_SECRET;
  if (!secret && process.env.NODE_ENV === 'production') {
    throw new Error('متغیر محیطی SESSION_SECRET در محیط پروداکشن تنظیم نشده است!');
  }
  return secret || 'razcoffee_default_dev_fallback_secret_key_32_chars';
}

export function createScopedToken(
  scope: SessionScope,
  payload: string,
  maxAgeMs: number = 30 * 24 * 60 * 60 * 1000,
): string {
  const secret = getSessionSecret();
  const expiresAt = Date.now() + maxAgeMs;
  const rawPayload = `${scope}:${payload}|${expiresAt}`;
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(rawPayload);
  const signature = hmac.digest('hex');
  return `${rawPayload}.${signature}`;
}

export function verifyScopedToken(
  expectedScope: SessionScope,
  token: string | undefined | null,
): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [rawPayload, signature] = parts;
  if (!rawPayload || !signature) return null;

  const secret = getSessionSecret();
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(rawPayload);
  const expectedSignature = hmac.digest('hex');

  try {
    const signatureBuffer = Buffer.from(signature, 'hex');
    const expectedBuffer = Buffer.from(expectedSignature, 'hex');

    if (signatureBuffer.length !== expectedBuffer.length) {
      return null;
    }

    const isMatched = crypto.timingSafeEqual(signatureBuffer, expectedBuffer);
    if (!isMatched) return null;

    const pipeIndex = rawPayload.lastIndexOf('|');
    if (pipeIndex === -1) return null;

    const fullPayload = rawPayload.substring(0, pipeIndex);
    const expiresAtStr = rawPayload.substring(pipeIndex + 1);
    const expiresAt = parseInt(expiresAtStr, 10);

    if (Number.isNaN(expiresAt) || Date.now() > expiresAt) {
      return null;
    }

    const colonIndex = fullPayload.indexOf(':');
    if (colonIndex === -1) return null;

    const scope = fullPayload.substring(0, colonIndex);
    const payload = fullPayload.substring(colonIndex + 1);

    if (scope !== expectedScope) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function createFormToken(purpose = 'otp_challenge'): string {
  const timestamp = Date.now();
  return createScopedToken('form', `${purpose}:${timestamp}`, 10 * 60 * 1000);
}

export function verifyFormToken(
  token: string,
  minAgeMs = 1000,
  maxAgeMs = 10 * 60 * 1000,
): boolean {
  const verified = verifyScopedToken('form', token);
  if (!verified) return false;

  const colonIndex = verified.indexOf(':');
  if (colonIndex === -1) return false;

  const timestampStr = verified.substring(colonIndex + 1);
  const issuedAt = parseInt(timestampStr, 10);
  if (Number.isNaN(issuedAt)) return false;

  const elapsed = Date.now() - issuedAt;
  return elapsed >= minAgeMs && elapsed <= maxAgeMs;
}

export function getClientIp(event: H3Event): string {
  const forwarded = getRequestIP(event, { xForwardedFor: true });
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || '127.0.0.1';
  }
  return '127.0.0.1';
}

export function setAdminSessionCookie(event: H3Event): void {
  const token = createScopedToken('admin', 'admin', 24 * 60 * 60 * 1000);
  setCookie(event, 'admin_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 24,
    path: '/',
  });
}

export function clearAdminSessionCookie(event: H3Event): void {
  deleteCookie(event, 'admin_session', { path: '/' });
}

export function isAdminAuthenticated(event: H3Event): boolean {
  const cookieVal = getCookie(event, 'admin_session');
  return verifyScopedToken('admin', cookieVal) === 'admin';
}

export function requireAdminAuth(event: H3Event): void {
  if (!isAdminAuthenticated(event)) {
    throw createError({
      statusCode: 401,
      statusMessage: 'دسترسی غیرمجاز. لطفاً مجدداً وارد پنل مدیریت شوید.',
    });
  }
}

export function setUserSessionCookie(event: H3Event, phone: string): void {
  const token = createScopedToken('user', phone, 30 * 24 * 60 * 60 * 1000);
  setCookie(event, 'user_phone', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 24 * 30,
    path: '/',
  });
}

export function clearUserSessionCookie(event: H3Event): void {
  deleteCookie(event, 'user_phone', { path: '/' });
}

export function getAuthenticatedUserPhone(event: H3Event): string | null {
  const cookieVal = getCookie(event, 'user_phone');
  return verifyScopedToken('user', cookieVal);
}
