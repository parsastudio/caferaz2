export interface BlendBeanRequirement {
  arabicaGrams: number;
  robustaGrams: number;
}

export function normalizeBlendPercentages(
  arabicaPct: number,
  robustaPct?: number,
): { arabicaPct: number; robustaPct: number } {
  const safeArabica = Math.min(100, Math.max(0, Math.round(arabicaPct)));
  if (robustaPct !== undefined && Math.round(robustaPct) + safeArabica === 100) {
    return { arabicaPct: safeArabica, robustaPct: Math.round(robustaPct) };
  }
  return { arabicaPct: safeArabica, robustaPct: 100 - safeArabica };
}

export function calculateBlendBeanRequirements(
  weightGrams: number,
  quantity: number,
  arabicaPct: number,
  robustaPct?: number,
): BlendBeanRequirement {
  const safeWeight = Math.max(0, Math.floor(weightGrams));
  const safeQty = Math.max(0, Math.floor(quantity));
  const totalGrams = safeWeight * safeQty;

  if (totalGrams === 0) {
    return { arabicaGrams: 0, robustaGrams: 0 };
  }

  const pct = normalizeBlendPercentages(arabicaPct, robustaPct);
  const arabicaGrams = Math.round((totalGrams * pct.arabicaPct) / 100);
  const robustaGrams = totalGrams - arabicaGrams;

  return { arabicaGrams, robustaGrams };
}

export function aggregateBeanRequirements(
  lines: ReadonlyArray<{
    weightGrams: number;
    quantity: number;
    arabicaPct: number;
    robustaPct?: number;
  }>,
): BlendBeanRequirement {
  let arabicaGrams = 0;
  let robustaGrams = 0;

  for (const line of lines) {
    const req = calculateBlendBeanRequirements(
      line.weightGrams,
      line.quantity,
      line.arabicaPct,
      line.robustaPct,
    );
    arabicaGrams += req.arabicaGrams;
    robustaGrams += req.robustaGrams;
  }

  return { arabicaGrams, robustaGrams };
}

export function calculateMaxPacksForBlend(params: {
  stockArabicaGrams: number;
  stockRobustaGrams: number;
  weightGrams: number;
  arabicaPct: number;
  robustaPct?: number;
}): number {
  const safeWeight = Math.max(1, Math.floor(params.weightGrams));
  const safeArabicaStock = Math.max(0, Math.floor(params.stockArabicaGrams));
  const safeRobustaStock = Math.max(0, Math.floor(params.stockRobustaGrams));
  const pct = normalizeBlendPercentages(params.arabicaPct, params.robustaPct);

  const perPack = calculateBlendBeanRequirements(
    safeWeight,
    1,
    pct.arabicaPct,
    pct.robustaPct,
  );

  const limits: number[] = [];
  if (perPack.arabicaGrams > 0) {
    limits.push(Math.floor(safeArabicaStock / perPack.arabicaGrams));
  }
  if (perPack.robustaGrams > 0) {
    limits.push(Math.floor(safeRobustaStock / perPack.robustaGrams));
  }

  if (limits.length === 0) return 0;
  return Math.max(0, Math.min(...limits));
}

export function parseBlendPercentagesFromLabel(
  blendLabel: string | null | undefined,
): { arabicaPct: number; robustaPct: number } | null {
  if (!blendLabel) return null;

  const english = blendLabel
    .replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1632));

  const arabicaMatch = english.match(/(\d{1,3})\s*[%٪]?\s*(?:عربیکا|arabica)/i);
  const robustaMatch = english.match(/(\d{1,3})\s*[%٪]?\s*(?:روبوستا|robusta)/i);

  if (arabicaMatch && robustaMatch) {
    const a = parseInt(arabicaMatch[1]!, 10);
    const r = parseInt(robustaMatch[1]!, 10);
    if (a + r === 100) return { arabicaPct: a, robustaPct: r };
  }
  if (arabicaMatch) {
    const a = parseInt(arabicaMatch[1]!, 10);
    if (a >= 0 && a <= 100) return { arabicaPct: a, robustaPct: 100 - a };
  }
  if (robustaMatch) {
    const r = parseInt(robustaMatch[1]!, 10);
    if (r >= 0 && r <= 100) return { arabicaPct: 100 - r, robustaPct: r };
  }
  return null;
}
