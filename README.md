# کافه راز (Cafe Raz)

فروشگاه تخصصی تک‌محصولی قهوه فله اسپرسو با امکان شخصی‌سازی درصد عربیکا/روبوستا، نوع آسیاب، خرید چندبسته‌ای، سیستم کوپن هوشمند و پنل مدیریت یکپارچه.

## پشته فنی
- **Framework:** Nuxt 4 + Vue 3 (`<script setup>`) + Nitro
- **Language:** TypeScript (Strict)
- **Database:** PostgreSQL + Drizzle ORM
- **Validation:** Zod
- **Styling:** Tailwind CSS v4

## راه‌اندازی محلی
cp .env.example .env
pnpm install
pnpm db:push
pnpm db:seed
pnpm dev

## دستورات کاربردی
- `pnpm build` — بیلد پروداکشن
- `pnpm typecheck` — بررسی کامل تایپ‌های TypeScript
- `pnpm db:generate` — تولید فایل migration از روی `server/db/schema.ts`
- `pnpm db:migrate` — اجرای migrationها در پروداکشن
- `pnpm db:push` — اعمال سریع تغییرات اسکیما در توسعه
- `pnpm db:seed` — مقداردهی اولیه دیتابیس (در پروداکشن بدون `ALLOW_DESTRUCTIVE_SEED=true` مسدود است)

## نکات امنیتی پروداکشن
- تنظیم `SESSION_SECRET` با حداقل ۳۲ کاراکتر تصادفی الزامی است.
- در صورت قرار گرفتن پشت پروکسی معکوس، `TRUST_PROXY=true` تنظیم شود.
- تنظیم `SMS_API_KEY` در محیط پروداکشن برای ارسال واقعی کد OTP الزامی است.
- فایل‌های استاتیک `public/Vazirmatn.woff2` و `public/landing-page-main-pic.webp` را پیش از بیلد بررسی کنید.
