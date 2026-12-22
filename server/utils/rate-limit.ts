import type { H3Event } from 'h3';

interface RateLimitEntry {
  count: number;
  windowStart: number;
}

const MAX_ENTRIES = 10_000;
const PRUNE_EVERY_N_WRITES = 200;

const bucket = new Map<string, RateLimitEntry>();
let writeCounter = 0;

function pruneExpiredEntries(now: number, maxWindowMs: number): void {
  for (const [key, entry] of bucket.entries()) {
    if (now - entry.windowStart > maxWindowMs) {
      bucket.delete(key);
    }
  }
}

function enforceMemoryBound(now: number, windowMs: number): void {
  writeCounter += 1;
  if (bucket.size >= MAX_ENTRIES || writeCounter >= PRUNE_EVERY_N_WRITES) {
    writeCounter = 0;
    pruneExpiredEntries(now, Math.max(windowMs, 15 * 60 * 1000));
  }

  if (bucket.size >= MAX_ENTRIES) {
    const excess = bucket.size - MAX_ENTRIES + 500;
    let removed = 0;
    for (const key of bucket.keys()) {
      bucket.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function isRateLimited(
  key: string,
  maxAttempts: number,
  windowMs: number,
): boolean {
  const entry = bucket.get(key);
  if (!entry) return false;
  if (Date.now() - entry.windowStart > windowMs) {
    bucket.delete(key);
    return false;
  }
  return entry.count >= maxAttempts;
}

export function recordRateLimitHit(key: string, windowMs: number): number {
  const now = Date.now();
  enforceMemoryBound(now, windowMs);

  const existing = bucket.get(key);
  if (!existing || now - existing.windowStart > windowMs) {
    bucket.set(key, { count: 1, windowStart: now });
    return 1;
  }

  existing.count += 1;
  return existing.count;
}

export function resetRateLimit(key: string): void {
  bucket.delete(key);
}

export function enforceRateLimit(
  event: H3Event,
  options: {
    prefix: string;
    identifier?: string;
    maxAttempts: number;
    windowMs: number;
    message?: string;
  },
): void {
  const ip = getClientIp(event);
  const key = options.identifier
    ? `${options.prefix}:${ip}:${options.identifier}`
    : `${options.prefix}:${ip}`;

  if (isRateLimited(key, options.maxAttempts, options.windowMs)) {
    throw createError({
      statusCode: 429,
      statusMessage:
        options.message ||
        'تعداد درخواست‌های شما بیش از حد مجاز است. لطفاً کمی بعد مجدداً تلاش کنید.',
    });
  }

  recordRateLimitHit(key, options.windowMs);
}
