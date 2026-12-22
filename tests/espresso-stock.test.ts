import { describe, it, expect } from 'vitest';
import {
  normalizeBlendPercentages,
  calculateBlendBeanRequirements,
  aggregateBeanRequirements,
  calculateMaxPacksForBlend,
  parseBlendPercentagesFromLabel,
} from '../app/core/espresso-stock';

describe('espresso-stock', () => {
  it('normalizes blend percentages to sum to 100', () => {
    expect(normalizeBlendPercentages(70, 30)).toEqual({
      arabicaPct: 70,
      robustaPct: 30,
    });
    expect(normalizeBlendPercentages(65)).toEqual({
      arabicaPct: 65,
      robustaPct: 35,
    });
    expect(normalizeBlendPercentages(120)).toEqual({
      arabicaPct: 100,
      robustaPct: 0,
    });
    expect(normalizeBlendPercentages(-10)).toEqual({
      arabicaPct: 0,
      robustaPct: 100,
    });
  });

  it('calculates exact arabica/robusta grams per blend without drift', () => {
    expect(calculateBlendBeanRequirements(1000, 1, 30, 70)).toEqual({
      arabicaGrams: 300,
      robustaGrams: 700,
    });

    const odd = calculateBlendBeanRequirements(333, 1, 33, 67);
    expect(odd.arabicaGrams + odd.robustaGrams).toBe(333);
  });

  it('aggregates bean requirements across multiple custom lines', () => {
    const total = aggregateBeanRequirements([
      { weightGrams: 1000, quantity: 2, arabicaPct: 50, robustaPct: 50 },
      { weightGrams: 500, quantity: 1, arabicaPct: 100, robustaPct: 0 },
      { weightGrams: 1000, quantity: 1, arabicaPct: 30, robustaPct: 70 },
    ]);
    expect(total).toEqual({
      arabicaGrams: 1800,
      robustaGrams: 1700,
    });
  });

  it('computes max packs bounded by the scarcer bean stock', () => {
    expect(
      calculateMaxPacksForBlend({
        stockArabicaGrams: 1000,
        stockRobustaGrams: 5000,
        weightGrams: 1000,
        arabicaPct: 30,
        robustaPct: 70,
      }),
    ).toBe(3);

    expect(
      calculateMaxPacksForBlend({
        stockArabicaGrams: 0,
        stockRobustaGrams: 5000,
        weightGrams: 500,
        arabicaPct: 0,
        robustaPct: 100,
      }),
    ).toBe(10);

    expect(
      calculateMaxPacksForBlend({
        stockArabicaGrams: 200,
        stockRobustaGrams: 5000,
        weightGrams: 500,
        arabicaPct: 50,
        robustaPct: 50,
      }),
    ).toBe(0);
  });

  it('parses Persian and English blend labels as fallback', () => {
    expect(parseBlendPercentagesFromLabel('۷۰٪ روبوستا / ۳۰٪ عربیکا')).toEqual({
      arabicaPct: 30,
      robustaPct: 70,
    });
    expect(parseBlendPercentagesFromLabel('۱۰۰٪ عربیکا')).toEqual({
      arabicaPct: 100,
      robustaPct: 0,
    });
    expect(parseBlendPercentagesFromLabel('۱۰۰٪ روبوستا')).toEqual({
      arabicaPct: 0,
      robustaPct: 100,
    });
    expect(parseBlendPercentagesFromLabel('میکس ویژه')).toBeNull();
  });
});
