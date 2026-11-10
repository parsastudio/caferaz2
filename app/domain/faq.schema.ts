import { z } from 'zod';
import { NormalizedMultilineStringSchema } from '~/domain/shared.schema';

export const FaqItemSchema = z.object({
  id: z.string(),
  question: z.string().min(2, 'صورت سوال باید حداقل ۲ حرف باشد.'),
  answer: z.string().min(2, 'پاسخ سوال باید حداقل ۲ حرف باشد.'),
});

export const CreateFaqInputSchema = z.object({
  question: NormalizedMultilineStringSchema.pipe(
    z.string().min(2, 'صورت سوال باید حداقل ۲ حرف باشد.').max(300, 'صورت سوال بیش از حد طولانی است.'),
  ),
  answer: NormalizedMultilineStringSchema.pipe(
    z.string().min(2, 'پاسخ سوال باید حداقل ۲ حرف باشد.').max(2000, 'پاسخ سوال بیش از حد طولانی است.'),
  ),
});

export const UpdateFaqInputSchema = CreateFaqInputSchema.extend({
  id: z.string().min(1, 'شناسه سوال الزامی است.'),
});

export type FaqItem = z.infer<typeof FaqItemSchema>;
export type CreateFaqInput = z.infer<typeof CreateFaqInputSchema>;
export type UpdateFaqInput = z.infer<typeof UpdateFaqInputSchema>;

export const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'faq_1',
    question: 'مدت زمان ارسال سفارش‌ها چقدر است؟',
    answer:
      'سفارشات ثبت‌شده بلافاصله وارد فرآیند آماده‌سازی و بسته‌بندی شده و ظرف مدت ۲۴ الی ۷۲ ساعت کاری از طریق پیک یا پست پیشتاز تحویل می‌گردند.',
  },
  {
    id: 'faq_2',
    question: 'چگونه می‌توانم ترکیب قهوه اختصاصی خودم را سفارش دهم؟',
    answer:
      'در بخش خرید بالای همین صفحه می‌توانید نسبت‌های متفاوتی از دانه عربیکا و روبوستا را بر اساس ذائقه خود انتخاب کنید و ویژگی‌های ترکیب را فوراً بسنجید.',
  },
  {
    id: 'faq_3',
    question: 'آیا پرداخت در محل فعال است؟',
    answer:
      'بله، به منظور افزایش امنیت و جلب اطمینان کامل شما، امکان پرداخت فاکتور پس از دریافت کالا درب منزل یا محل کار در سراسر تهران فراهم شده است.',
  },
  {
    id: 'faq_4',
    question: 'تفاوت میان درجات مختلف آسیاب چیست؟',
    answer:
      'هر روش دم‌آوری نیازمند میزان درشتی یا نرمی مشخصی از پودر قهوه است. ما بر اساس انتخاب دستگاه شما (اسپرسوساز، موکاپات، فرانسه یا قهوه ترک) دانه‌ها را آسیاب می‌کنیم.',
  },
];
