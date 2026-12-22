import { eq, inArray } from 'drizzle-orm';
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

export async function getOptionsMap(
  keys: string[],
  executor: DbClient | DbTransaction = db,
): Promise<Map<string, unknown>> {
  const map = new Map<string, unknown>();
  if (keys.length === 0) return map;

  const rows = await executor
    .select({ key: options.key, value: options.value })
    .from(options)
    .where(inArray(options.key, keys));

  for (const row of rows) {
    map.set(row.key, row.value);
  }
  return map;
}

export async function getShippingOptionsFromDb(
  executor: DbClient | DbTransaction = db,
): Promise<{
  tehranDeliveryFee: number;
  otherCitiesDeliveryFee: number;
  freeShippingMinWeightGrams: number | null;
}> {
  const map = await getOptionsMap(
    [
      'tehran_delivery_fee',
      'other_cities_delivery_fee',
      'free_shipping_min_weight_grams',
    ],
    executor,
  );

  const tehranRaw = map.get('tehran_delivery_fee');
  const otherRaw = map.get('other_cities_delivery_fee');
  const freeRaw = map.get('free_shipping_min_weight_grams');

  return {
    tehranDeliveryFee:
      typeof tehranRaw === 'number' &&
      Number.isFinite(tehranRaw) &&
      tehranRaw >= 0
        ? Math.floor(tehranRaw)
        : DEFAULT_TEHRAN_DELIVERY_FEE,
    otherCitiesDeliveryFee:
      typeof otherRaw === 'number' &&
      Number.isFinite(otherRaw) &&
      otherRaw >= 0
        ? Math.floor(otherRaw)
        : DEFAULT_OTHER_CITIES_DELIVERY_FEE,
    freeShippingMinWeightGrams:
      freeRaw === undefined
        ? DEFAULT_FREE_SHIPPING_MIN_WEIGHT_GRAMS
        : freeRaw === null || freeRaw === 0
          ? null
          : typeof freeRaw === 'number' &&
              Number.isFinite(freeRaw) &&
              freeRaw >= 500
            ? Math.floor(freeRaw)
            : null,
  };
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
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: options.key,
      set: { value, updatedAt: new Date() },
    });
}

export async function getSiteContentFromDb(
  executor: DbClient | DbTransaction = db,
): Promise<SiteContent> {
  const load = async () => {
    const raw = await getOption('site_content', executor);
    return raw
      ? deepMergeSiteContent(DEFAULT_SITE_CONTENT, raw)
      : DEFAULT_SITE_CONTENT;
  };
  if (executor !== db) return load();
  return getCachedCatalogValue('site_content', load);
}

export async function saveSiteContentToDb(
  content: SiteContent,
  executor: DbClient | DbTransaction = db,
): Promise<void> {
  await setOption('site_content', content, executor);
  invalidateCatalogCache('site_content');
}

export async function getFaqsFromDb(
  executor: DbClient | DbTransaction = db,
): Promise<FaqItem[]> {
  const load = async () => {
    const raw = await getOption('site_faq', executor);
    if (raw === undefined) return DEFAULT_FAQS;
    const parsed = z.array(FaqItemSchema).safeParse(raw);
    return parsed.success ? parsed.data : DEFAULT_FAQS;
  };
  if (executor !== db) return load();
  return getCachedCatalogValue('site_faq', load);
}

export async function saveFaqsToDb(
  faqs: FaqItem[],
  executor: DbClient | DbTransaction = db,
): Promise<void> {
  await setOption('site_faq', faqs, executor);
  invalidateCatalogCache('site_faq');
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
