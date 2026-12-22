import {
  SiteContentSchema,
  DEFAULT_SITE_CONTENT,
  type SiteContent,
  type FlattenedContentItem,
} from '../domain/content.schema';

function isPlainObject(item: unknown): item is Record<string, unknown> {
  return Boolean(
    item &&
      typeof item === 'object' &&
      !Array.isArray(item) &&
      !(item instanceof Date),
  );
}

export function deepMergeSiteContent(
  fallback: SiteContent,
  override?: unknown,
): SiteContent {
  if (!isPlainObject(override)) {
    return fallback;
  }

  const result: Record<string, unknown> = { ...fallback };

  for (const key of Object.keys(override)) {
    const fallbackVal = result[key];
    const overrideVal = override[key];

    if (Array.isArray(overrideVal)) {
      result[key] = overrideVal;
    } else if (isPlainObject(fallbackVal) && isPlainObject(overrideVal)) {
      result[key] = {
        ...fallbackVal,
        ...overrideVal,
      };
    } else if (overrideVal !== undefined && overrideVal !== null) {
      result[key] = overrideVal;
    }
  }

  const parsed = SiteContentSchema.safeParse(result);
  return parsed.success ? parsed.data : fallback;
}

export function flattenContent(
  obj: unknown,
  prefix = '',
): FlattenedContentItem[] {
  const items: FlattenedContentItem[] = [];

  if (obj === null || obj === undefined) {
    return items;
  }

  if (
    typeof obj === 'string' ||
    typeof obj === 'number' ||
    typeof obj === 'boolean'
  ) {
    const strVal = String(obj);
    items.push({
      path: prefix,
      value: strVal,
      isMultiline: strVal.length > 60 || strVal.includes('\n'),
    });
    return items;
  }

  if (Array.isArray(obj)) {
    obj.forEach((val, idx) => {
      const currentPath = prefix ? `${prefix}.${idx}` : `${idx}`;
      items.push(...flattenContent(val, currentPath));
    });
    return items;
  }

  if (typeof obj === 'object') {
    for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
      const currentPath = prefix ? `${prefix}.${key}` : key;
      items.push(...flattenContent(val, currentPath));
    }
  }

  return items;
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function setNestedValue(
  obj: object,
  path: string,
  value: unknown,
): Record<string, unknown> {
  const keys = path.split('.');
  if (
    keys.length === 0 ||
    keys.some((k) => !k || FORBIDDEN_KEYS.has(k))
  ) {
    throw new Error('مسیر کلید نامعتبر یا غیرمجاز است.');
  }

  const root = structuredClone(obj) as Record<string, unknown>;
  let current: Record<string, unknown> = root;

  for (let i = 0; i < keys.length - 1; i += 1) {
    const key = keys[i]!;
    const nextKey = keys[i + 1]!;
    const isNextKeyIndex = /^\d+$/.test(nextKey);

    if (
      !Object.prototype.hasOwnProperty.call(current, key) ||
      current[key] === undefined ||
      current[key] === null ||
      typeof current[key] !== 'object'
    ) {
      current[key] = isNextKeyIndex ? [] : {};
    }

    current = current[key] as Record<string, unknown>;
  }

  const lastKey = keys[keys.length - 1]!;
  const targetOldVal = Object.prototype.hasOwnProperty.call(current, lastKey)
    ? current[lastKey]
    : undefined;

  if (typeof targetOldVal === 'number') {
    const num = Number(value);
    current[lastKey] = Number.isNaN(num) ? value : num;
  } else if (typeof targetOldVal === 'boolean') {
    current[lastKey] = value === 'true' || value === true;
  } else {
    current[lastKey] = value;
  }

  return root;
}

export function isItemMatchingCategory(
  path: string,
  categoryId: string,
): boolean {
  switch (categoryId) {
    case 'product_basic':
      return path === 'product.name' || path === 'product.description';
    case 'layout':
      return path.startsWith('layout.');
    case 'hero':
      return path.startsWith('hero.') || path.startsWith('faqHeader.');
    case 'config':
      return (
        path.startsWith('product.') &&
        path !== 'product.name' &&
        path !== 'product.description'
      );
    case 'whyUs':
      return path.startsWith('whyUs.');
    case 'checkout':
      return path.startsWith('checkout.');
    case 'auth':
      return path.startsWith('auth.');
    case 'profile':
      return path.startsWith('profile.');
    case 'error':
      return path.startsWith('error.');
    default:
      return true;
  }
}
