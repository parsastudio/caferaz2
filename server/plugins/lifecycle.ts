import { and, eq, lt, or } from 'drizzle-orm';
import { pool } from '../db';

const OTP_CLEANUP_INTERVAL_MS = 60 * 60 * 1000;

export default defineNitroPlugin((nitroApp) => {
  const timer = setInterval(async () => {
    try {
      const now = Date.now();
      const oneHourAgo = new Date(now - 60 * 60 * 1000);
      const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000);
      await db
        .delete(otpRecords)
        .where(
          or(
            lt(otpRecords.createdAt, oneDayAgo),
            and(eq(otpRecords.used, true), lt(otpRecords.expiresAt, oneHourAgo)),
          ),
        );
    } catch (err) {
      console.error('[OTP Cleanup] Failed:', err);
    }
  }, OTP_CLEANUP_INTERVAL_MS);

  timer.unref?.();

  nitroApp.hooks.hook('close', async () => {
    clearInterval(timer);
    await pool.end().catch(() => undefined);
  });
});
