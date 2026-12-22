import { eq } from 'drizzle-orm';
import { z } from 'zod';
import type { DbClient, DbTransaction } from '../db';

const StoredAdminCredsSchema = z.object({
  username: z.string(),
  passwordHash: z.string(),
  sessionVersion: z.string().optional(),
});

export type StoredAdminCreds = z.infer<typeof StoredAdminCredsSchema>;

export async function getOption<T>(
  key: string,
  executor: DbClient | DbTransaction = db,
): Promise<T | undefined> {
  try {
    const [row] = await executor
      .select()
      .from(options)
      .where(eq(options.key, key))
      .limit(1);

    if (!row) return undefined;
    return row.value as T;
  } catch (err) {
    console.error(`[DB] Failed to read option "${key}":`, err);
    throw err;
  }
}

export async function lockOptionForUpdate<T>(
  key: string,
  tx: DbTransaction,
): Promise<T | undefined> {
  const [row] = await tx
    .select()
    .from(options)
    .where(eq(options.key, key))
    .limit(1)
    .for('update');
  if (!row) return undefined;
  return row.value as T;
}

export async function setOption(
  key: string,
  value: unknown,
  executor: DbClient | DbTransaction = db,
): Promise<void> {
  await executor
    .insert(options)
    .values({ key, value })
    .onConflictDoUpdate({
      target: options.key,
      set: { value },
    });
}

export async function getSiteContentFromDb(
  executor: DbClient | DbTransaction = db,
): Promise<SiteContent> {
  const raw = await getOption('site_content', executor);
  return raw
    ? deepMergeSiteContent(DEFAULT_SITE_CONTENT, raw)
    : DEFAULT_SITE_CONTENT;
}

export async function saveSiteContentToDb(
  content: SiteContent,
  executor: DbClient | DbTransaction = db,
): Promise<void> {
  await setOption('site_content', content, executor);
}

export async function getFaqsFromDb(
  executor: DbClient | DbTransaction = db,
): Promise<FaqItem[]> {
  const raw = await getOption('site_faq', executor);
  if (raw === undefined) return DEFAULT_FAQS;
  const parsed = z.array(FaqItemSchema).safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_FAQS;
}

export async function saveFaqsToDb(
  faqs: FaqItem[],
  executor: DbClient | DbTransaction = db,
): Promise<void> {
  await setOption('site_faq', faqs, executor);
}

export async function getTehranDeliveryFeeFromDb(
  executor: DbClient | DbTransaction = db,
): Promise<number> {
  const val = await getOption<unknown>('tehran_delivery_fee', executor);
  return typeof val === 'number' && Number.isFinite(val) && val >= 0
    ? Math.floor(val)
    : DEFAULT_TEHRAN_DELIVERY_FEE;
}

export async function getOtherCitiesDeliveryFeeFromDb(
  executor: DbClient | DbTransaction = db,
): Promise<number> {
  const val = await getOption<unknown>('other_cities_delivery_fee', executor);
  return typeof val === 'number' && Number.isFinite(val) && val >= 0
    ? Math.floor(val)
    : DEFAULT_OTHER_CITIES_DELIVERY_FEE;
}

export async function getFreeShippingMinWeightGramsFromDb(
  executor: DbClient | DbTransaction = db,
): Promise<number | null> {
  const val = await getOption<unknown>(
    'free_shipping_min_weight_grams',
    executor,
  );
  if (val === undefined) return DEFAULT_FREE_SHIPPING_MIN_WEIGHT_GRAMS;
  if (val === null || val === 0) return null;
  return typeof val === 'number' && Number.isFinite(val) && val >= 500
    ? Math.floor(val)
    : null;
}

export async function getLastRoastDateFromDb(): Promise<string | null> {
  const val = await getOption<unknown>('last_roast_date');
  return typeof val === 'string' ? val : null;
}

export async function getAdminCredentialsFromDb(): Promise<StoredAdminCreds | null> {
  const raw = await getOption('admin_credentials');
  const parsed = StoredAdminCredsSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export async function saveAdminCredentialsToDb(
  creds: StoredAdminCreds,
): Promise<void> {
  await setOption('admin_credentials', creds);
}
