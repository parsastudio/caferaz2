import crypto from 'node:crypto';

export function generateId(prefix = 'id'): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto
    .pbkdf2Sync(password, salt, 600000, 64, 'sha512')
    .toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const parts = storedHash.split(':');
    if (parts.length !== 2) return false;
    const [salt, hash] = parts;
    if (!salt || !hash) return false;

    const verifyHash = crypto
      .pbkdf2Sync(password, salt, 600000, 64, 'sha512')
      .toString('hex');

    const storedBuf = Buffer.from(hash, 'hex');
    const verifyBuf = Buffer.from(verifyHash, 'hex');
    if (storedBuf.length !== verifyBuf.length) return false;

    return crypto.timingSafeEqual(storedBuf, verifyBuf);
  } catch {
    return false;
  }
}
