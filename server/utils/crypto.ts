import crypto from 'node:crypto';
import { promisify } from 'node:util';

const pbkdf2Async = promisify(crypto.pbkdf2);
const PBKDF2_ITERATIONS = 600_000;
const PBKDF2_KEYLEN = 64;
const PBKDF2_DIGEST = 'sha512';
const HEX_REGEX = /^[0-9a-f]+$/i;

export function generateId(prefix = 'id'): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

export function hmacSha256Hex(secret: string, message: string): string {
  return crypto.createHmac('sha256', secret).update(message).digest('hex');
}

export function safeHexEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length || a.length % 2 !== 0) return false;
  if (!HEX_REGEX.test(a) || !HEX_REGEX.test(b)) return false;
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function safeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function hashPasswordAsync(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await pbkdf2Async(
    password,
    salt,
    PBKDF2_ITERATIONS,
    PBKDF2_KEYLEN,
    PBKDF2_DIGEST,
  );
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${derived.toString('hex')}`;
}

export async function verifyPasswordAsync(
  password: string,
  storedHash: string,
): Promise<boolean> {
  try {
    let iterations = PBKDF2_ITERATIONS;
    let salt = '';
    let hash = '';

    if (storedHash.startsWith('pbkdf2$')) {
      const parts = storedHash.split('$');
      if (parts.length !== 4) return false;
      const iterStr = parts[1];
      salt = parts[2] || '';
      hash = parts[3] || '';
      if (!iterStr || !/^\d+$/.test(iterStr)) return false;
      iterations = parseInt(iterStr, 10);
      if (iterations < 100_000 || iterations > 2_000_000) return false;
    } else {
      const parts = storedHash.split(':');
      if (parts.length !== 2) return false;
      salt = parts[0] || '';
      hash = parts[1] || '';
    }

    if (!salt || !hash || !HEX_REGEX.test(hash)) return false;

    const derived = await pbkdf2Async(
      password,
      salt,
      iterations,
      PBKDF2_KEYLEN,
      PBKDF2_DIGEST,
    );

    return safeHexEqual(hash, derived.toString('hex'));
  } catch {
    return false;
  }
}
