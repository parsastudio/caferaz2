import { describe, it, expect } from 'vitest';
import {
  extractBaseCatalogTitle,
  groupCatalogItemsByVariant,
  parseUnitWeightGrams,
} from '../app/core/catalog-view';
import type { CatalogItemDto } from '../app/domain/catalog.schema';

function makeItem(overrides: Partial<CatalogItemDto>): CatalogItemDto {
  return {
    id: 'cat_1',
    sectionId: 'sec_instant',
    title: 'قهوه فوری کلاسیک',
    subtitle: 'طعمی گرم و اقتصادی',
    description: 'توضیحات نمونه',
    unitLabel: 'بسته ۱۰۰ گرمی',
    price: 210_000,
    stockCount: 10,
    trackStock: true,
    imageUrl: null,
    badgeText: null,
    isFeatured: false,
    isActive: true,
    sortOrder: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('catalog-view variants', () => {
  it('parses Persian and English weight units accurately', () => {
    expect(parseUnitWeightGrams('بسته ۱۰۰ گرمی')).toBe(100);
    expect(parseUnitWeightGrams('شیشه 250 گرم')).toBe(250);
    expect(parseUnitWeightGrams('۱ کیلوگرم')).toBe(1000);
    expect(parseUnitWeightGrams('بسته ۲۰ عددی')).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('extracts base titles cleanly for both identical and suffixed names', () => {
    expect(extractBaseCatalogTitle('قهوه فوری کلاسیک')).toBe('قهوه فوری کلاسیک');
    expect(extractBaseCatalogTitle('قهوه فوری کلاسیک - ۲۵۰ گرم')).toBe(
      'قهوه فوری کلاسیک',
    );
    expect(extractBaseCatalogTitle('قهوه فوری گلد ویژه (۵۰۰ گرمی)')).toBe(
      'قهوه فوری گلد ویژه',
    );
  });

  it('groups variants under one card sorted by weight ascending', () => {
    const groups = groupCatalogItemsByVariant([
      makeItem({
        id: 'cat_500',
        title: 'قهوه فوری کلاسیک - ۵۰۰ گرم',
        unitLabel: 'بسته ۵۰۰ گرمی',
        price: 870_000,
        sortOrder: 2,
      }),
      makeItem({
        id: 'cat_100',
        title: 'قهوه فوری کلاسیک',
        unitLabel: 'بسته ۱۰۰ گرمی',
        price: 210_000,
        sortOrder: 0,
      }),
      makeItem({
        id: 'cat_250',
        title: 'قهوه فوری کلاسیک (۲۵۰ گرمی)',
        unitLabel: 'بسته ۲۵۰ گرمی',
        price: 460_000,
        sortOrder: 1,
      }),
      makeItem({
        id: 'cat_mix',
        title: 'کافی‌میکس ۳ در ۱ کافه راز',
        unitLabel: 'بسته ۲۰ عددی',
        price: 290_000,
        sortOrder: 3,
      }),
    ]);

    expect(groups).toHaveLength(2);
    expect(groups[0]?.title).toBe('قهوه فوری کلاسیک');
    expect(groups[0]?.variants.map((v) => v.id)).toEqual([
      'cat_100',
      'cat_250',
      'cat_500',
    ]);
    expect(groups[1]?.variants).toHaveLength(1);
  });
});
