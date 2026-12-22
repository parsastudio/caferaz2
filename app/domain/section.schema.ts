import { z } from 'zod';
import {
  NormalizedStringSchema,
  NormalizedMultilineStringSchema,
} from './shared.schema';

export const SectionArchetypeSchema = z.enum(['custom_blend', 'standard_sku']);
export const StoreSectionSlugSchema = z.enum(['espresso', 'instant', 'powders']);

export const STORE_SECTION_IDS = {
  espresso: 'sec_espresso',
  instant: 'sec_instant',
  powders: 'sec_powders',
} as const;

export const SafeImageUrlSchema = z
  .string()
  .max(500, 'آدرس تصویر بیش از حد طولانی است.')
  .refine(
    (val) => {
      if (!val) return true;
      return (
        val.startsWith('/media/') ||
        val.startsWith('/') ||
        val.startsWith('https://')
      );
    },
    { message: 'آدرس تصویر نامعتبر است.' },
  );

export const StoreSectionDtoSchema = z.object({
  id: z.string(),
  slug: StoreSectionSlugSchema,
  archetype: SectionArchetypeSchema,
  title: z.string(),
  subtitle: z.string(),
  description: z.string(),
  coverImageUrl: z.string().nullable(),
  isActive: z.boolean(),
  sortOrder: z.number().int(),
});

export const UpdateStoreSectionInputSchema = z.object({
  title: NormalizedStringSchema.pipe(
    z.string().min(2, 'عنوان بخش باید حداقل ۲ حرف باشد.').max(120),
  ).optional(),
  subtitle: NormalizedStringSchema.pipe(z.string().max(240)).optional(),
  description: NormalizedMultilineStringSchema.pipe(
    z.string().max(1000),
  ).optional(),
  coverImageUrl: SafeImageUrlSchema.nullable().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(1000).optional(),
});

export const DEFAULT_STORE_SECTIONS: StoreSectionDto[] = [
  {
    id: STORE_SECTION_IDS.espresso,
    slug: 'espresso',
    archetype: 'custom_blend',
    title: 'قهوه اسپرسو فله',
    subtitle: 'ترکیب و آسیاب اختصاصی بر اساس ذائقه شما',
    description:
      'رست تخصصی و فروش مستقیم دانه‌های عربیکا و روبوستا با امکان شخصی‌سازی کامل نسبت ترکیب، وزن بسته‌بندی و درجه آسیاب.',
    coverImageUrl: '/landing-page-main-pic.webp',
    isActive: true,
    sortOrder: 0,
  },
  {
    id: STORE_SECTION_IDS.instant,
    slug: 'instant',
    archetype: 'standard_sku',
    title: 'قهوه فوری',
    subtitle: 'آماده‌سازی سریع با عطر و طعم ماندگار',
    description:
      'انواع قهوه گلد، کلاسیک و میکس فوری با کیفیت بالا و بسته‌بندی پلمپ برای مصرف روزانه خانه و محل کار.',
    coverImageUrl: null,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: STORE_SECTION_IDS.powders,
    slug: 'powders',
    archetype: 'standard_sku',
    title: 'پودریجات و نوشیدنی‌های گرم',
    subtitle: 'هات‌چاکلت، کاپوچینو، ماسالا و طعم‌های ویژه',
    description:
      'مجموعه منتخب پودرهای نوشیدنی گرم با غلظت عالی و عطر دلپذیر برای روزهای سرد و پذیرایی سریع.',
    coverImageUrl: null,
    isActive: false,
    sortOrder: 2,
  },
];

export type SectionArchetype = z.infer<typeof SectionArchetypeSchema>;
export type StoreSectionSlug = z.infer<typeof StoreSectionSlugSchema>;
export type StoreSectionDto = z.infer<typeof StoreSectionDtoSchema>;
export type UpdateStoreSectionInput = z.infer<
  typeof UpdateStoreSectionInputSchema
>;
