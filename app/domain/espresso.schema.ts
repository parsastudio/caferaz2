import { z } from 'zod';
import {
  NormalizedStringSchema,
  NormalizedMultilineStringSchema,
} from './shared.schema';
import { SafeImageUrlSchema } from './section.schema';

const MAX_SAFE_WEIGHT_GRAMS = 50_000;

export const EspressoWeightOptionDtoSchema = z.object({
  id: z.string(),
  productId: z.string(),
  weightGrams: z.number().int().min(100).max(MAX_SAFE_WEIGHT_GRAMS),
  label: z.string(),
  isActive: z.boolean(),
  sortOrder: z.number().int(),
});

export const CreateEspressoWeightOptionInputSchema = z.object({
  productId: z.string().min(1, 'شناسه محصول الزامی است.'),
  weightGrams: z
    .number()
    .int('وزن باید عدد صحیح (گرم) باشد.')
    .min(100, 'حداقل وزن قابل تعریف ۱۰۰ گرم است.')
    .max(MAX_SAFE_WEIGHT_GRAMS, 'حداکثر وزن قابل تعریف ۵۰ کیلوگرم است.'),
  label: NormalizedStringSchema.pipe(
    z.string().min(2, 'عنوان نمایشی وزن باید حداقل ۲ حرف باشد.').max(60),
  ),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

export const UpdateEspressoWeightOptionInputSchema =
  CreateEspressoWeightOptionInputSchema.omit({ productId: true }).partial();

export const EspressoBlendOptionDtoSchema = z.object({
  id: z.string(),
  productId: z.string(),
  title: z.string(),
  description: z.string(),
  imageUrl: z.string().nullable().default(null),
  arabicaPct: z.number().int().min(0).max(100),
  robustaPct: z.number().int().min(0).max(100),
  caffeine: z.number().int().min(0).max(100),
  body: z.number().int().min(0).max(100),
  aroma: z.number().int().min(0).max(100),
  tasteNote: z.string(),
  isActive: z.boolean(),
  sortOrder: z.number().int(),
});

const EspressoBlendFieldsSchema = z.object({
  title: NormalizedStringSchema.pipe(
    z.string().min(2, 'نام ترکیب باید حداقل ۲ حرف باشد.').max(120),
  ),
  description: NormalizedMultilineStringSchema.pipe(
    z.string().max(400),
  ).default(''),
  imageUrl: SafeImageUrlSchema.nullable().optional(),
  arabicaPct: z.number().int().min(0).max(100),
  robustaPct: z.number().int().min(0).max(100),
  caffeine: z.number().int().min(0).max(100).default(50),
  body: z.number().int().min(0).max(100).default(50),
  aroma: z.number().int().min(0).max(100).default(50),
  tasteNote: NormalizedStringSchema.pipe(z.string().max(180)).default(''),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

export const CreateEspressoBlendOptionInputSchema = EspressoBlendFieldsSchema.extend(
  {
    productId: z.string().min(1, 'شناسه محصول الزامی است.'),
  },
).refine((data) => data.arabicaPct + data.robustaPct === 100, {
  message: 'مجموع درصد عربیکا و روبوستا باید دقیقاً ۱۰۰ باشد.',
  path: ['arabicaPct'],
});

export const UpdateEspressoBlendOptionInputSchema =
  EspressoBlendFieldsSchema.partial().refine(
    (data) => {
      if (data.arabicaPct === undefined && data.robustaPct === undefined) {
        return true;
      }
      if (data.arabicaPct === undefined || data.robustaPct === undefined) {
        return false;
      }
      return data.arabicaPct + data.robustaPct === 100;
    },
    {
      message: 'مجموع درصد عربیکا و روبوستا باید دقیقاً ۱۰۰ باشد.',
      path: ['arabicaPct'],
    },
  );

export const EspressoGrindOptionDtoSchema = z.object({
  id: z.string(),
  productId: z.string(),
  title: z.string(),
  description: z.string(),
  isActive: z.boolean(),
  sortOrder: z.number().int(),
});

export const CreateEspressoGrindOptionInputSchema = z.object({
  productId: z.string().min(1, 'شناسه محصول الزامی است.'),
  title: NormalizedStringSchema.pipe(
    z.string().min(2, 'عنوان آسیاب باید حداقل ۲ حرف باشد.').max(120),
  ),
  description: NormalizedMultilineStringSchema.pipe(
    z.string().max(300),
  ).default(''),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

export const UpdateEspressoGrindOptionInputSchema =
  CreateEspressoGrindOptionInputSchema.omit({ productId: true }).partial();

export const EspressoConfigDtoSchema = z.object({
  weights: z.array(EspressoWeightOptionDtoSchema),
  blends: z.array(EspressoBlendOptionDtoSchema),
  grinds: z.array(EspressoGrindOptionDtoSchema),
  allowCustomWeight: z.boolean(),
  minCustomWeightGrams: z.number().int().min(100),
  maxCustomWeightGrams: z.number().int().min(100),
});

export type EspressoWeightOptionDto = z.infer<
  typeof EspressoWeightOptionDtoSchema
>;
export type CreateEspressoWeightOptionInput = z.infer<
  typeof CreateEspressoWeightOptionInputSchema
>;
export type UpdateEspressoWeightOptionInput = z.infer<
  typeof UpdateEspressoWeightOptionInputSchema
>;
export type EspressoBlendOptionDto = z.infer<
  typeof EspressoBlendOptionDtoSchema
>;
export type CreateEspressoBlendOptionInput = z.infer<
  typeof CreateEspressoBlendOptionInputSchema
>;
export type UpdateEspressoBlendOptionInput = z.infer<
  typeof UpdateEspressoBlendOptionInputSchema
>;
export type EspressoGrindOptionDto = z.infer<
  typeof EspressoGrindOptionDtoSchema
>;
export type CreateEspressoGrindOptionInput = z.infer<
  typeof CreateEspressoGrindOptionInputSchema
>;
export type UpdateEspressoGrindOptionInput = z.infer<
  typeof UpdateEspressoGrindOptionInputSchema
>;
export type EspressoConfigDto = z.infer<typeof EspressoConfigDtoSchema>;
