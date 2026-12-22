import { z } from 'zod';
import { NormalizedStringSchema } from './shared.schema';

export const CartCustomBlendItemSchema = z.object({
  key: z.string().min(1),
  itemType: z.literal('custom_blend'),
  sectionId: z.string().nullable().optional(),
  productId: z.string().min(1),
  blendOptionId: z.string().min(1).optional(),
  grindOptionId: z.string().min(1).optional(),
  weightGrams: z.number().int().min(100).max(50_000),
  quantity: z.number().int().min(1).max(500),
  blend: NormalizedStringSchema.pipe(z.string().min(1)),
  grind: NormalizedStringSchema.pipe(z.string().min(1)),
  arabicaPct: z.number().int().min(0).max(100),
  robustaPct: z.number().int().min(0).max(100),
});

export const CartStandardSkuItemSchema = z.object({
  key: z.string().min(1),
  itemType: z.literal('standard_sku'),
  sectionId: z.string().min(1),
  catalogItemId: z.string().min(1),
  quantity: z.number().int().min(1).max(500),
});

export const CartItemSchema = z.discriminatedUnion('itemType', [
  CartCustomBlendItemSchema,
  CartStandardSkuItemSchema,
]);

export const StoredCartStateSchema = z.object({
  version: z.literal(1),
  items: z.array(CartItemSchema).max(50),
});

export type CartCustomBlendItem = z.infer<typeof CartCustomBlendItemSchema>;
export type CartStandardSkuItem = z.infer<typeof CartStandardSkuItemSchema>;
export type CartItem = z.infer<typeof CartItemSchema>;
export type StoredCartState = z.infer<typeof StoredCartStateSchema>;
