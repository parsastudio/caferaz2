-- مهاجرت غیرمخرب برای افزودن تصویر اختصاصی به بلندهای اسپرسو و تاریخ تولد اختیاری کاربران
BEGIN;

ALTER TABLE espresso_blend_options
  ADD COLUMN IF NOT EXISTS image_url text;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS birth_date text;

COMMIT;
