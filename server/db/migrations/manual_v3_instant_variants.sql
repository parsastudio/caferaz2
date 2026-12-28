-- غیرمخرب: افزودن ۳ وزن (۱۰۰، ۲۵۰ و ۵۰۰ گرم) برای قهوه فوری گلد ویژه و کلاسیک در دیتابیس فعلی
BEGIN;

UPDATE catalog_items
SET is_active = false,
    is_featured = false,
    updated_at = NOW()
WHERE id IN ('cat_inst_gold_200', 'cat_inst_classic_200');

INSERT INTO catalog_items (
  id,
  section_id,
  title,
  subtitle,
  description,
  unit_label,
  price,
  stock_count,
  track_stock,
  image_url,
  badge_text,
  is_featured,
  is_active,
  sort_order
)
VALUES
  (
    'cat_inst_gold_100',
    'sec_instant',
    'قهوه فوری گلد ویژه',
    'فریز درای معطر با تلخی ملایم',
    'قهوه فوری گلد با بافت کریستالی، عطر لطیف و حلالیت سریع در آب داغ و شیر. مناسب مصرف روزانه خانه و محیط کار.',
    'بسته ۱۰۰ گرمی',
    280000,
    40,
    true,
    NULL,
    'پرفروش',
    true,
    true,
    0
  ),
  (
    'cat_inst_gold_250',
    'sec_instant',
    'قهوه فوری گلد ویژه',
    'فریز درای معطر با تلخی ملایم',
    'قهوه فوری گلد با بافت کریستالی، عطر لطیف و حلالیت سریع در آب داغ و شیر. مناسب مصرف روزانه خانه و محیط کار.',
    'بسته ۲۵۰ گرمی',
    620000,
    35,
    true,
    NULL,
    'پرفروش',
    true,
    true,
    1
  ),
  (
    'cat_inst_gold_500',
    'sec_instant',
    'قهوه فوری گلد ویژه',
    'فریز درای معطر با تلخی ملایم',
    'قهوه فوری گلد با بافت کریستالی، عطر لطیف و حلالیت سریع در آب داغ و شیر. مناسب مصرف روزانه خانه و محیط کار.',
    'بسته ۵۰۰ گرمی',
    1180000,
    25,
    true,
    NULL,
    'پرفروش',
    true,
    true,
    2
  ),
  (
    'cat_inst_classic_100',
    'sec_instant',
    'قهوه فوری کلاسیک',
    'طعمی گرم، گیرا و اقتصادی',
    'انتخاب محبوب طرفداران قهوه فوری با کافئین متعادل و طعم کلاسیک برشته.',
    'بسته ۱۰۰ گرمی',
    210000,
    55,
    true,
    NULL,
    'اقتصادی',
    true,
    true,
    3
  ),
  (
    'cat_inst_classic_250',
    'sec_instant',
    'قهوه فوری کلاسیک',
    'طعمی گرم، گیرا و اقتصادی',
    'انتخاب محبوب طرفداران قهوه فوری با کافئین متعادل و طعم کلاسیک برشته.',
    'بسته ۲۵۰ گرمی',
    460000,
    45,
    true,
    NULL,
    'اقتصادی',
    true,
    true,
    4
  ),
  (
    'cat_inst_classic_500',
    'sec_instant',
    'قهوه فوری کلاسیک',
    'طعمی گرم، گیرا و اقتصادی',
    'انتخاب محبوب طرفداران قهوه فوری با کافئین متعادل و طعم کلاسیک برشته.',
    'بسته ۵۰۰ گرمی',
    870000,
    30,
    true,
    NULL,
    'اقتصادی',
    true,
    true,
    5
  )
ON CONFLICT (id) DO NOTHING;

COMMIT;
