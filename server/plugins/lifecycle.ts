import { and, eq, lt, or, sql } from 'drizzle-orm';
import { pool } from '../db';

const OTP_CLEANUP_INTERVAL_MS = 60 * 60 * 1000;
const ORPHAN_MEDIA_CLEANUP_INTERVAL_MS = 6 * 60 * 60 * 1000;
const ORPHAN_MEDIA_MIN_AGE_MS = 24 * 60 * 60 * 1000;

async function cleanupExpiredOtps() {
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
}

async function cleanupOrphanMediaAssets() {
  const cutoff = new Date(Date.now() - ORPHAN_MEDIA_MIN_AGE_MS);
  const deleted = await db
    .delete(mediaAssets)
    .where(
      and(
        lt(mediaAssets.createdAt, cutoff),
        sql`NOT EXISTS (
          SELECT 1 FROM ${storeSections}
          WHERE ${storeSections.coverImageUrl} = '/media/' || ${mediaAssets.filename}
        )`,
        sql`NOT EXISTS (
          SELECT 1 FROM ${catalogItems}
          WHERE ${catalogItems.imageUrl} = '/media/' || ${mediaAssets.filename}
        )`,
        sql`NOT EXISTS (
          SELECT 1 FROM ${espressoBlendOptions}
          WHERE ${espressoBlendOptions.imageUrl} = '/media/' || ${mediaAssets.filename}
        )`,
      ),
    )
    .returning({ filename: mediaAssets.filename });

  for (const row of deleted) {
    await deleteMediaFile(row.filename);
  }
}

export default defineNitroPlugin((nitroApp) => {
  const otpTimer = setInterval(async () => {
    try {
      await cleanupExpiredOtps();
    } catch (err) {
      console.error('[OTP Cleanup] Failed:', err);
    }
  }, OTP_CLEANUP_INTERVAL_MS);

  const mediaTimer = setInterval(async () => {
    try {
      await cleanupOrphanMediaAssets();
    } catch (err) {
      console.error('[Media Cleanup] Failed:', err);
    }
  }, ORPHAN_MEDIA_CLEANUP_INTERVAL_MS);

  otpTimer.unref?.();
  mediaTimer.unref?.();

  nitroApp.hooks.hook('close', async () => {
    clearInterval(otpTimer);
    clearInterval(mediaTimer);
    await pool.end().catch(() => undefined);
  });
});
