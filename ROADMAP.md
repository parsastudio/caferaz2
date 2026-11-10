# نقشه راه بازنویسی و ارتقای معماری «کافه راز» (Nuxt 4 + Nitro + Drizzle ORM)

## فاز ۱: زیرساخت، پیکربندی تم، لایه Domain (Zod) و لایه Core (Pure Functions)
- [x] ۱.۱. پیکربندی `package.json`، `nuxt.config.ts`، `drizzle.config.ts` و سیستم توکن‌های تم در `app/assets/css/main.css`
- [x] ۱.۲. پیاده‌سازی کامل لایه `app/domain/` (اسکیماهای Zod و استخراج تایپ با `z.infer` بدون هیچ‌گونه تایپ دستی)
- [x] ۱.۳. پیاده‌سازی کامل لایه `app/core/` (توابع خالص قیمت‌گذاری، تخفیف، تقویم جلالی، نرمال‌سازها و درخت نظرات)

## فاز ۲: لایه دیتابیس (Drizzle ORM)، امنیت سرور و سرویس‌های پایه Nitro
- [x] ۲.۱. تعریف اسکیمای کامل PostgreSQL در `server/db/schema.ts` با ساختار نرمال‌شده سفارش‌ها
- [x] ۲.۲. راه‌اندازی اتصال دیتابیس `server/db/index.ts` و اسکریپت `server/db/seed.ts`
- [x] ۲.۳. پیاده‌سازی ابزارهای امنیتی سرور (`crypto.ts`, `session.ts`, `dto-mappers.ts`, `otp.ts`, `sms.ts`, `options-repository.ts`)

## فاز ۳: پیاده‌سازی APIهای عمومی و احراز هویت در Nitro (`server/api/`)
- [x] ۳.۱. پیاده‌سازی اندپوینت `GET /api/bootstrap` و روت‌های احراز هویت (`/api/auth/*`)
- [x] ۳.۲. پیاده‌سازی اندپوینت اعتبارسنجی کوپن (`POST /api/coupons/validate`) و ثبت اتمیک سفارش (`POST /api/orders`)
- [x] ۳.۳. پیاده‌سازی اندپوینت‌های دیدگاه‌های عمومی (`/api/comments`) و سفارش‌های پروفایل کاربر (`GET /api/profile/orders`)

## فاز ۴: کامپوزبل‌های مرکزی، سیستم دیزاین پایه و صفحه اصلی محصول (Landing & Customizer)
- [x] ۴.۱. پیاده‌سازی کامپوزبل‌های واکنشی (`useAuthState`, `useSiteData`, `useCoffeeCustomizer`, `useToast`)
- [x] ۴.۲. پیاده‌سازی کامپوننت‌های پایه UI و کامپوننت‌های Layout (`AdminStatusBar`, `UserStatusBar`, `AppFooter`, `default.vue`)
- [x] ۴.۳. پیاده‌سازی کامپوننت‌های سفارشی‌ساز قهوه، بخش نظرات با Optimistic UI، مزایا و سوالات متداول در `app/pages/index.vue`

## فاز ۵: جریان تسویه حساب چندمرحله‌ای (Checkout)، صفحه ورود و پیشخوان کاربری
- [x] ۵.۱. پیاده‌سازی کامپوزبل `useCheckoutFlow` و کامپوننت‌های ۴ مرحله‌ای مودال تسویه حساب
- [x] ۵.۲. پیاده‌سازی صفحه ورود/ثبت‌نام (`app/pages/login.vue`) و پیشخوان کاربری (`app/pages/profile.vue`)

## فاز ۶: APIها و پنل مدیریت یکپارچه ادمین (`/admin/*`) و نهایی‌سازی پروداکشن
- [x] ۶.۱. پیاده‌سازی کامل اندپوینت‌های محافظت‌شده ادمین (`server/api/admin/*`) با تراکنش‌های اتمیک موجودی
- [x] ۶.۲. پیاده‌سازی Layout و ۸ صفحه مدیریتی پنل ادمین (`app/pages/admin/*`) و صفحات خطا/سئو

## فاز ۷: پالایش معماری، حذف کدهای مرده و یکپارچه‌سازی DRY
- [x] ۷.۱. حذف اسکیماها و توابع مرده، تولید خودکار اسکیماهای متنی `content.schema.ts` و ادغام توکن‌های تم در `@theme`
- [x] ۷.۲. افزودن کلید خارجی Cascade روی درخت نظرات، حذف ستون افزونه `grindType` و ایجاد لایه کمکی `db-helpers.ts`
- [x] ۷.۳. بازنویسی روت‌های API با `readValidatedBody`، کوئری رابطه‌ای Drizzle و حذف روت مرده نظرات
- [x] ۷.۴. ارتقای کامپوننت‌ها به `defineModel`، ادغام استیت‌های `useCheckoutFlow`، یکپارچه‌سازی DOM در نوارهای وضعیت و ساخت `SectionErrorBoundary` و `OrderStatusBadge`
- [x] ۷.۵. بازنویسی صفحات کاربری و پنل ادمین با اتصال مستقیم واکنشی به `useFetch` و کامپوننت‌های مشترک
