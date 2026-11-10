import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db';
import { options } from '../db/schema';
import {
  DEFAULT_SITE_CONTENT,
  type SiteContent,
} from '~/domain/content.schema';
import {
  DEFAULT_FAQS,
  FaqItemSchema,
  type FaqItem,
} from '~/domain/faq.schema';
import { DEFAULT_TEHRAN_DELIVERY_FEE } from '~/domain/product.schema';
import { deepMergeSiteContent } from '~/core/content-flattener';

export async function getSiteContentFromDb(): Promise<SiteContent> {
  try {
    const [row] = await db
      .select()
      .from(options)
      .where(eq(options.key, 'site_content'))
      .limit(1);

    if (!row || !row.value) {
      return DEFAULT_SITE_CONTENT;
    }

    return deepMergeSiteContent(DEFAULT_SITE_CONTENT, row.value);
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export async function saveSiteContentToDb(content: SiteContent): Promise<void> {
  await db
    .insert(options)
    .values({
      key: 'site_content',
      value: content,
    })
    .onConflictDoUpdate({
      target: options.key,
      set: { value: content },
    });
}

export async function getFaqsFromDb(): Promise<FaqItem[]> {
  try {
    const [row] = await db
      .select()
      .from(options)
      .where(eq(options.key, 'site_faq'))
      .limit(1);

    if (!row || !row.value) {
      return DEFAULT_FAQS;
    }

    const parsed = z.array(FaqItemSchema).safeParse(row.value);
    return parsed.success ? parsed.data : DEFAULT_FAQS;
  } catch {
    return DEFAULT_FAQS;
  }
}

export async function saveFaqsToDb(faqs: FaqItem[]): Promise<void> {
  await db
    .insert(options)
    .values({
      key: 'site_faq',
      value: faqs,
    })
    .onConflictDoUpdate({
      target: options.key,
      set: { value: faqs },
    });
}

export async function getTehranDeliveryFeeFromDb(): Promise<number> {
  try {
    const [row] = await db
      .select()
      .from(options)
      .where(eq(options.key, 'tehran_delivery_fee'))
      .limit(1);

    if (!row || typeof row.value !== 'number') {
      return DEFAULT_TEHRAN_DELIVERY_FEE;
    }
    return row.value;
  } catch {
    return DEFAULT_TEHRAN_DELIVERY_FEE;
  }
}

export async function getLastRoastDateFromDb(): Promise<string | null> {
  try {
    const [row] = await db
      .select()
      .from(options)
      .where(eq(options.key, 'last_roast_date'))
      .limit(1);

    if (!row || typeof row.value !== 'string') {
      return null;
    }
    return row.value;
  } catch {
    return null;
  }
}
