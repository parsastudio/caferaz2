import { eq } from 'drizzle-orm';
import { z } from 'zod';
import type { DbClient, DbTransaction } from '../db';

const StoredAdminCredsSchema = z.object({
  username: z.string(),
  passwordHash: z.string(),
});

export type StoredAdminCreds = z.infer<typeof StoredAdminCredsSchema>;

export async function getOption<T>(
  key: string,
  executor: DbClient | DbTransaction = db,
): Promise<T | null> {
  try {
    const [row] = await executor
      .select()
      .from(options)
      .where(eq(options.key, key))
      .limit(1);

    return (row?.value as T) ?? null;
  } catch {
    return null;
  }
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

export async function getSiteContentFromDb(): Promise<SiteContent> {
  const raw = await getOption('site_content');
  return raw ? deepMergeSiteContent(DEFAULT_SITE_CONTENT, raw) : DEFAULT_SITE_CONTENT;
}

export async function saveSiteContentToDb(content: SiteContent): Promise<void> {
  await setOption('site_content', content);
}

export async function getFaqsFromDb(): Promise<FaqItem[]> {
  const raw = await getOption('site_faq');
  if (!raw) return DEFAULT_FAQS;
  const parsed = z.array(FaqItemSchema).safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_FAQS;
}

export async function saveFaqsToDb(faqs: FaqItem[]): Promise<void> {
  await setOption('site_faq', faqs);
}

export async function getTehranDeliveryFeeFromDb(
  executor: DbClient | DbTransaction = db,
): Promise<number> {
  const val = await getOption<unknown>('tehran_delivery_fee', executor);
  return typeof val === 'number' ? val : DEFAULT_TEHRAN_DELIVERY_FEE;
}

export async function getOtherCitiesDeliveryFeeFromDb(
  executor: DbClient | DbTransaction = db,
): Promise<number> {
  const val = await getOption<unknown>('other_cities_delivery_fee', executor);
  return typeof val === 'number' ? val : DEFAULT_OTHER_CITIES_DELIVERY_FEE;
}

export async function getFreeShippingMinWeightGramsFromDb(
  executor: DbClient | DbTransaction = db,
): Promise<number | null> {
  const val = await getOption<unknown>(
    'free_shipping_min_weight_grams',
    executor,
  );
  if (val === null) return null;
  return typeof val === 'number' && val >= 500
    ? val
    : DEFAULT_FREE_SHIPPING_MIN_WEIGHT_GRAMS;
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
