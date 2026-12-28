import type {
  CatalogItemDto,
  CatalogFilterOptions,
} from '../domain/catalog.schema';
import { toEnglishDigits, toPersianDigits } from './normalizers';

export interface GroupedCatalogProduct {
  groupKey: string;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string | null;
  badgeText: string | null;
  isFeatured: boolean;
  variants: CatalogItemDto[];
}

export function parseUnitWeightGrams(unitLabel: string): number {
  const normalized = toEnglishDigits(unitLabel).replace(/[,٬\s]/g, '');
  const kgMatch = normalized.match(/(\d+(?:\.\d+)?)(?:کیلوگرم|کیلو|kg)/i);
  if (kgMatch) {
    return Math.round(parseFloat(kgMatch[1]!) * 1000);
  }
  const gMatch = normalized.match(/(\d+(?:\.\d+)?)(?:گرمی|گرم|g)/i);
  if (gMatch) {
    return Math.round(parseFloat(gMatch[1]!));
  }
  return Number.MAX_SAFE_INTEGER;
}

export function extractBaseCatalogTitle(title: string): string {
  const cleaned = title
    .replace(
      /\s*(?:[-–—|]\s*(?:\d+|[۰-۹]+)\s*(?:گرمی|گرم|کیلوگرمی|کیلوگرم|کیلو|عددی|g|kg)|\(\s*(?:\d+|[۰-۹]+)\s*(?:گرمی|گرم|کیلوگرمی|کیلوگرم|کیلو|عددی|g|kg)\s*\))\s*$/i,
      '',
    )
    .trim();
  return cleaned || title.trim();
}

export function groupCatalogItemsByVariant(
  items: ReadonlyArray<CatalogItemDto>,
): GroupedCatalogProduct[] {
  const groups = new Map<string, GroupedCatalogProduct>();
  const order: string[] = [];

  for (const item of items) {
    const baseTitle = extractBaseCatalogTitle(item.title);
    const groupKey = baseTitle.toLowerCase();

    const existing = groups.get(groupKey);
    if (!existing) {
      order.push(groupKey);
      groups.set(groupKey, {
        groupKey,
        title: baseTitle,
        subtitle: item.subtitle,
        description: item.description,
        imageUrl: item.imageUrl,
        badgeText: item.badgeText,
        isFeatured: item.isFeatured,
        variants: [item],
      });
    } else {
      existing.variants.push(item);
      if (!existing.imageUrl && item.imageUrl) {
        existing.imageUrl = item.imageUrl;
      }
      if (!existing.subtitle && item.subtitle) {
        existing.subtitle = item.subtitle;
      }
      if (!existing.description && item.description) {
        existing.description = item.description;
      }
      if (!existing.badgeText && item.badgeText) {
        existing.badgeText = item.badgeText;
      }
      if (item.isFeatured) {
        existing.isFeatured = true;
      }
    }
  }

  return order.map((key) => {
    const group = groups.get(key)!;
    group.variants.sort((a, b) => {
      const weightDiff =
        parseUnitWeightGrams(a.unitLabel) - parseUnitWeightGrams(b.unitLabel);
      if (weightDiff !== 0) return weightDiff;
      return a.sortOrder - b.sortOrder || a.price - b.price;
    });
    return group;
  });
}

export function isCatalogItemOutOfStock(item: CatalogItemDto): boolean {
  return item.trackStock && item.stockCount <= 0;
}

export function getCatalogItemStockLabel(item: CatalogItemDto): string {
  if (!item.trackStock) return 'آماده ارسال';
  if (item.stockCount <= 0) return 'ناموجود';
  if (item.stockCount <= 5) {
    return `${toPersianDigits(item.stockCount)} عدد باقی مانده`;
  }
  return 'موجود در انبار';
}

export function formatMenuIndex(index: number): string {
  return toPersianDigits(String(index + 1).padStart(2, '0'));
}

export function extractCatalogBadges(
  items: ReadonlyArray<CatalogItemDto>,
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const clean = item.badgeText?.trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      result.push(clean);
    }
  }
  return result;
}

export function filterAndSortCatalogItems(
  items: ReadonlyArray<CatalogItemDto>,
  options: CatalogFilterOptions,
): CatalogItemDto[] {
  const selectedBadge = options.badge?.trim() || null;

  const filtered = items.filter((item) => {
    if (options.inStockOnly && isCatalogItemOutOfStock(item)) {
      return false;
    }
    if (selectedBadge && (item.badgeText?.trim() || null) !== selectedBadge) {
      return false;
    }
    return true;
  });

  if (options.sortBy === 'price_asc') {
    return [...filtered].sort(
      (a, b) => a.price - b.price || a.sortOrder - b.sortOrder,
    );
  }

  if (options.sortBy === 'price_desc') {
    return [...filtered].sort(
      (a, b) => b.price - a.price || a.sortOrder - b.sortOrder,
    );
  }

  return [...filtered].sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) {
      return a.isFeatured ? -1 : 1;
    }
    return a.sortOrder - b.sortOrder;
  });
}

export function splitInstantSpotlight(
  items: ReadonlyArray<CatalogItemDto>,
  allowSpotlight: boolean,
): { spotlight: CatalogItemDto | null; rest: CatalogItemDto[] } {
  if (!allowSpotlight || items.length === 0) {
    return { spotlight: null, rest: [...items] };
  }

  const featuredAvailableIdx = items.findIndex(
    (item) => item.isFeatured && !isCatalogItemOutOfStock(item),
  );
  const firstAvailableIdx = items.findIndex(
    (item) => !isCatalogItemOutOfStock(item),
  );
  const chosenIdx =
    featuredAvailableIdx >= 0
      ? featuredAvailableIdx
      : firstAvailableIdx >= 0
        ? firstAvailableIdx
        : 0;

  const spotlight = items[chosenIdx] ?? null;
  if (!spotlight) {
    return { spotlight: null, rest: [...items] };
  }

  const rest = items.filter((_, idx) => idx !== chosenIdx);
  return { spotlight, rest };
}
