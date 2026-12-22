import crypto from 'node:crypto';
import type { H3Event } from 'h3';

const DEV_ONLY_FALLBACK_SECRET = 'razcoffee_dev_only_local_secret_never_use_in_prod';
const MAX_USED_FORM_NONCES = 10_000;
const usedFormNonces = new Map<string, number>();

export function getSessionSecret(): string {
  const { sessionSecret } = resolveServerConfig();
  if (process.env.NODE_ENV === 'production') {
    if (!sessionSecret || sessionSecret.length < 32) {
      throw new Error(
        'متغیر محیطی SESSION_SECRET (یا NUXT_SESSION_SECRET) در محیط پروداکشن باید حداقل ۳۲ کاراکتر باشد.',
      );
    }
    return sessionSecret;
  }
  return sessionSecret || DEV_ONLY_FALLBACK_SECRET;
}

function pruneUsedFormNonces(now: number): void {
  for (const [nonce, expiresAt] of usedFormNonces.entries()) {
    if (now > expiresAt) {
      usedFormNonces.delete(nonce);
    }
  }
  if (usedFormNonces.size >= MAX_USED_FORM_NONCES) {
    const excess = usedFormNonces.size - MAX_USED_FORM_NONCES + 500;
    let removed = 0;
    for (const key of usedFormNonces.keys()) {
      usedFormNonces.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function createScopedToken(
  scope: SessionScope,
  payload: string,
  maxAgeMs: number = 30 * 24 * 60 * 60 * 1000,
): string {
  const secret = getSessionSecret();
  const expiresAt = Date.now() + maxAgeMs;
  const rawPayload = `${scope}:${payload}|${expiresAt}`;
  const signature = hmacSha256Hex(secret, rawPayload);
  return `${rawPayload}.${signature}`;
}

export function verifyScopedToken(
  expectedScope: SessionScope,
  token: string | undefined | null,
): string | null {
  if (!token) return null;
  const dotIndex = token.lastIndexOf('.');
  if (dotIndex <= 0 || dotIndex === token.length - 1) return null;

  const rawPayload = token.slice(0, dotIndex);
  const signature = token.slice(dotIndex + 1);
  if (!rawPayload || !signature) return null;

  const secret = getSessionSecret();
  const expectedSignature = hmacSha256Hex(secret, rawPayload);

  if (!safeHexEqual(signature, expectedSignature)) {
    return null;
  }

  const pipeIndex = rawPayload.lastIndexOf('|');
  if (pipeIndex === -1) return null;

  const fullPayload = rawPayload.slice(0, pipeIndex);
  const expiresAtStr = rawPayload.slice(pipeIndex + 1);
  if (!/^\d+$/.test(expiresAtStr)) return null;

  const expiresAt = parseInt(expiresAtStr, 10);
  if (Date.now() > expiresAt) {
    return null;
  }

  const colonIndex = fullPayload.indexOf(':');
  if (colonIndex === -1) return null;

  const scope = fullPayload.slice(0, colonIndex);
  const payload = fullPayload.slice(colonIndex + 1);

  if (scope !== expectedScope) {
    return null;
  }

  return payload;
}

export function createFormToken(purpose = 'otp_challenge'): string {
  const timestamp = Date.now();
  const nonce = crypto.randomBytes(12).toString('hex');
  return createScopedToken(
    'form',
    `${purpose}:${nonce}:${timestamp}`,
    10 * 60 * 1000,
  );
}

export function verifyFormToken(
  token: string,
  expectedPurpose = 'otp_challenge',
  minAgeMs = 1000,
  maxAgeMs = 10 * 60 * 1000,
): boolean {
  const verified = verifyScopedToken('form', token);
  if (!verified) return false;

  const parts = verified.split(':');
  if (parts.length !== 3) return false;

  const [purpose, nonce, timestampStr] = parts;
  if (!purpose || purpose !== expectedPurpose || !nonce || !timestampStr) {
    return false;
  }
  if (!/^\d+$/.test(timestampStr)) return false;

  const issuedAt = parseInt(timestampStr, 10);
  const now = Date.now();
  const elapsed = now - issuedAt;
  if (elapsed < minAgeMs || elapsed > maxAgeMs) {
    return false;
  }

  pruneUsedFormNonces(now);
  if (usedFormNonces.has(nonce)) {
    return false;
  }

  usedFormNonces.set(nonce, issuedAt + maxAgeMs);
  return true;
}

export function getClientIp(event: H3Event): string {
  const { trustProxy } = resolveServerConfig();

  if (trustProxy) {
    const realIp = getRequestHeader(event, 'x-real-ip')?.trim();
    if (realIp) return realIp;

    const forwarded = getRequestHeader(event, 'x-forwarded-for');
    if (forwarded) {
      const hops = forwarded
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const clientHop = hops[hops.length - 1];
      if (clientHop) return clientHop;
    }
  }

  return getRequestIP(event, { xForwardedFor: false }) || '127.0.0.1';
}

export function computeAdminSessionFingerprint(creds: StoredAdminCreds): string {
  return hmacSha256Hex(
    getSessionSecret(),
    `${creds.username}:${creds.passwordHash}:${creds.sessionVersion ?? ''}`,
  ).slice(0, 32);
}

export function setAdminSessionCookie(
  event: H3Event,
  creds: StoredAdminCreds,
): void {
  const fingerprint = computeAdminSessionFingerprint(creds);
  const token = createScopedToken('admin', fingerprint, 24 * 60 * 60 * 1000);
  setCookie(event, 'admin_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24,
    path: '/',
  });
}

export function clearAdminSessionCookie(event: H3Event): void {
  deleteCookie(event, 'admin_session', { path: '/' });
}

export async function isAdminAuthenticated(event: H3Event): Promise<boolean> {
  const cookieVal = getCookie(event, 'admin_session');
  const tokenFingerprint = verifyScopedToken('admin', cookieVal);
  if (!tokenFingerprint) return false;

  const storedCreds = await getAdminCredentialsFromDb();
  if (!storedCreds) return false;

  const expectedFingerprint = computeAdminSessionFingerprint(storedCreds);
  return safeStringEqual(tokenFingerprint, expectedFingerprint);
}

export async function requireAdminAuth(event: H3Event): Promise<void> {
  if (!(await isAdminAuthenticated(event))) {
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
    sameSite: 'lax',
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
