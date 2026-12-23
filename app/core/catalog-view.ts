import type {
  CatalogItemDto,
  CatalogFilterOptions,
} from '../domain/catalog.schema';
import { toPersianDigits } from './normalizers';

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
