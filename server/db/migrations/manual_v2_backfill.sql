-- اجرای این اسکریپت روی دیتابیس نسخه ۱ (پیش از اعمال قیدهای NOT NULL/CHECK نهایی) یا همراه با migration نسخه ۲ انجام شود.
-- قبل از اجرا حتماً بکاپ کامل PostgreSQL تهیه کنید.

BEGIN;

INSERT INTO store_sections (id, slug, archetype, title, subtitle, description, cover_image_url, is_active, sort_order)
VALUES
  (
    'sec_espresso',
    'espresso',
    'custom_blend',
    'قهوه اسپرسو فله',
    'ترکیب و آسیاب اختصاصی بر اساس ذائقه شما',
    'رست تخصصی و فروش مستقیم دانه‌های عربیکا و روبوستا با امکان شخصی‌سازی کامل نسبت ترکیب، وزن بسته‌بندی و درجه آسیاب.',
    '/landing-page-main-pic.webp',
    true,
    0
  ),
  (
    'sec_instant',
    'instant',
    'standard_sku',
    'قهوه فوری',
    'آماده‌سازی سریع با عطر و طعم ماندگار',
    'انواع قهوه گلد، کلاسیک و میکس فوری با کیفیت بالا و بسته‌بندی پلمپ برای مصرف روزانه خانه و محل کار.',
    NULL,
    true,
    1
  ),
  (
    'sec_powders',
    'powders',
    'standard_sku',
    'پودریجات و نوشیدنی‌های گرم',
    'هات‌چاکلت، کاپوچینو، ماسالا و طعم‌های ویژه',
    'مجموعه منتخب پودرهای نوشیدنی گرم با غلظت عالی و عطر دلپذیر برای روزهای سرد و پذیرایی سریع.',
    NULL,
    false,
    2
  )
ON CONFLICT (id) DO NOTHING;

-- اتصال محصول اسپرسو فعلی به بخش espresso
UPDATE products
SET section_id = 'sec_espresso'
WHERE section_id IS NULL;

-- بک‌فیل سفارش‌های قبلی برای مطابقت با فیلدهای snapshot
UPDATE order_items oi
SET
  item_type = 'custom_blend',
  section_id = COALESCE(oi.section_id, 'sec_espresso'),
  item_title = CASE
    WHEN oi.item_title = '' THEN COALESCE((SELECT p.name FROM products p WHERE p.id = oi.product_id), 'قهوه فله میکس ویژه اسپرسو')
    ELSE oi.item_title
  END,
  unit_label = COALESCE(oi.unit_label, oi.weight_grams::text || ' گرم'),
  arabica_pct_snapshot = COALESCE(
    oi.arabica_pct_snapshot,
    CASE
      WHEN oi.blend LIKE '%۱۰۰٪ عربیکا%' OR oi.blend LIKE '%100% عربیکا%' THEN 100
      WHEN oi.blend LIKE '%۱۰۰٪ روبوستا%' OR oi.blend LIKE '%100% روبوستا%' THEN 0
      WHEN oi.blend LIKE '%۷۰٪ عربیکا%' OR oi.blend LIKE '%70% عربیکا%' THEN 70
      WHEN oi.blend LIKE '%۳۰٪ عربیکا%' OR oi.blend LIKE '%30% عربیکا%' THEN 30
      ELSE 50
    END
  ),
  robusta_pct_snapshot = COALESCE(
    oi.robusta_pct_snapshot,
    CASE
      WHEN oi.blend LIKE '%۱۰۰٪ عربیکا%' OR oi.blend LIKE '%100% عربیکا%' THEN 0
      WHEN oi.blend LIKE '%۱۰۰٪ روبوستا%' OR oi.blend LIKE '%100% روبوستا%' THEN 100
      WHEN oi.blend LIKE '%۷۰٪ عربیکا%' OR oi.blend LIKE '%70% عربیکا%' THEN 30
      WHEN oi.blend LIKE '%۳۰٪ عربیکا%' OR oi.blend LIKE '%30% عربیکا%' THEN 70
      ELSE 50
    END
  )
WHERE oi.item_type = 'custom_blend';

-- حذف تنظیم قدیمی ارسال رایگان
DELETE FROM options WHERE key = 'free_shipping_min_weight_grams';

-- تنظیم اسکوپ کوپن‌های قبلی متصل به محصول اسپرسو
UPDATE coupons
SET scope = 'espresso'
WHERE product_id IS NOT NULL AND scope = 'all';

COMMIT;
