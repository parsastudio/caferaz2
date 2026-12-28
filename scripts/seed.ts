import 'dotenv/config';
import { db, pool } from '../server/db';
import {
  storeSections,
  products,
  pricing,
  espressoWeightOptions,
  espressoBlendOptions,
  espressoGrindOptions,
  catalogItems,
  mediaAssets,
  users,
  orders,
  orderItems,
  coupons,
  couponUsages,
  comments,
  options,
  otpRecords,
} from '../server/db/schema';
import { generateId, hashPasswordAsync } from '../server/utils/crypto';
import {
  DEFAULT_SITE_CONTENT,
  STATIC_BLENDS,
  STATIC_GRINDS,
} from '../app/domain/content.schema';
import {
  DEFAULT_PRODUCT_PRICING,
  DEFAULT_STOCK_ARABICA_GRAMS,
  DEFAULT_STOCK_ROBUSTA_GRAMS,
  DEFAULT_MIN_CUSTOM_WEIGHT_GRAMS,
  DEFAULT_MAX_CUSTOM_WEIGHT_GRAMS,
} from '../app/domain/product.schema';
import {
  DEFAULT_FREE_SHIPPING_ENABLED,
  DEFAULT_FREE_SHIPPING_MIN_AMOUNT,
} from '../app/domain/shipping.schema';
import {
  DEFAULT_STORE_SECTIONS,
  STORE_SECTION_IDS,
} from '../app/domain/section.schema';
import { DEFAULT_FAQS } from '../app/domain/faq.schema';

async function main() {
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.ALLOW_DESTRUCTIVE_SEED !== 'true'
  ) {
    throw new Error(
      'اجرای seed مخرب در محیط پروداکشن مسدود است. در صورت اطمینان کامل ALLOW_DESTRUCTIVE_SEED=true تنظیم کنید.',
    );
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD || '';
  if (process.env.NODE_ENV === 'production' && adminPassword.length < 10) {
    throw new Error(
      'در محیط پروداکشن تنظیم SEED_ADMIN_PASSWORD با حداقل ۱۰ کاراکتر الزامی است.',
    );
  }
  const effectiveAdminPassword = adminPassword || 'admin123';
  if (!adminPassword) {
    console.warn(
      '⚠️ SEED_ADMIN_PASSWORD تنظیم نشده است؛ از رمز پیش‌فرض محیط توسعه استفاده می‌شود.',
    );
  }

  console.log('🌱 Starting Cafe Raz v2 database seed with Drizzle ORM...');

  await db.delete(otpRecords);
  await db.delete(options);
  await db.delete(couponUsages);
  await db.delete(orderItems);
  await db.delete(orders);
  await db.delete(coupons);
  await db.delete(comments);
  await db.delete(espressoWeightOptions);
  await db.delete(espressoBlendOptions);
  await db.delete(espressoGrindOptions);
  await db.delete(catalogItems);
  await db.delete(pricing);
  await db.delete(users);
  await db.delete(products);
  await db.delete(storeSections);
  await db.delete(mediaAssets);

  await db.insert(storeSections).values(
    DEFAULT_STORE_SECTIONS.map((s) => ({
      id: s.id,
      slug: s.slug,
      archetype: s.archetype,
      title: s.title,
      subtitle: s.subtitle,
      description: s.description,
      coverImageUrl: s.coverImageUrl,
      isActive: s.isActive,
      sortOrder: s.sortOrder,
    })),
  );

  const mainProductId = 'prod_coffee_bulk_01';

  await db.insert(products).values({
    id: mainProductId,
    sectionId: STORE_SECTION_IDS.espresso,
    name: 'قهوه فله میکس ویژه اسپرسو',
    description:
      'ترکیبی اقتصادی و باکیفیت از دانه‌های مرغوب عربیکا و روبوستا با طعم یاد متعادل و قیمتی فراتر از انتظار. ایده‌آل برای مصارف روزانه خانگی، کافه‌ها و ادارات.',
    stockArabicaGrams: DEFAULT_STOCK_ARABICA_GRAMS,
    stockRobustaGrams: DEFAULT_STOCK_ROBUSTA_GRAMS,
    allowCustomWeight: true,
    minCustomWeightGrams: DEFAULT_MIN_CUSTOM_WEIGHT_GRAMS,
    maxCustomWeightGrams: DEFAULT_MAX_CUSTOM_WEIGHT_GRAMS,
    isActive: true,
  });

  await db.insert(pricing).values({
    id: 'prc_main_01',
    productId: mainProductId,
    pricePerKgArabica: DEFAULT_PRODUCT_PRICING.pricePerKgArabica,
    pricePerKgRobusta: DEFAULT_PRODUCT_PRICING.pricePerKgRobusta,
  });

  await db.insert(espressoWeightOptions).values([
    {
      id: 'wopt_500',
      productId: mainProductId,
      weightGrams: 500,
      label: 'نیم کیلو (۵۰۰ گرم)',
      isActive: true,
      sortOrder: 0,
    },
    {
      id: 'wopt_1000',
      productId: mainProductId,
      weightGrams: 1000,
      label: '۱ کیلوگرم',
      isActive: true,
      sortOrder: 1,
    },
    {
      id: 'wopt_2000',
      productId: mainProductId,
      weightGrams: 2000,
      label: '۲ کیلوگرم',
      isActive: true,
      sortOrder: 2,
    },
    {
      id: 'wopt_5000',
      productId: mainProductId,
      weightGrams: 5000,
      label: '۵ کیلوگرم',
      isActive: true,
      sortOrder: 3,
    },
  ]);

  await db.insert(espressoBlendOptions).values(
    STATIC_BLENDS.map((b, idx) => ({
      id: `bopt_${idx + 1}`,
      productId: mainProductId,
      title: b.value,
      description: b.desc,
      arabicaPct: b.profile.arabica,
      robustaPct: b.profile.robusta,
      caffeine: b.profile.caffeine,
      body: b.profile.body,
      aroma: b.profile.aroma,
      tasteNote: b.profile.label,
      isActive: true,
      sortOrder: idx,
    })),
  );

  await db.insert(espressoGrindOptions).values(
    STATIC_GRINDS.map((g, idx) => ({
      id: `gopt_${idx + 1}`,
      productId: mainProductId,
      title: g.value,
      description: g.desc,
      isActive: true,
      sortOrder: idx,
    })),
  );

  await db.insert(catalogItems).values([
    {
      id: 'cat_inst_gold_100',
      sectionId: STORE_SECTION_IDS.instant,
      title: 'قهوه فوری گلد ویژه - ۱۰۰ گرم',
      subtitle: 'فریز درای معطر با تلخی ملایم',
      description:
        'قهوه فوری گلد با بافت کریستالی، عطر لطیف و حلالیت سریع در آب داغ و شیر. مناسب مصرف روزانه خانه و محیط کار.',
      unitLabel: 'بسته ۱۰۰ گرمی',
      price: 280000,
      stockCount: 40,
      trackStock: true,
      imageUrl: null,
      badgeText: 'پرفروش',
      isFeatured: true,
      isActive: true,
      sortOrder: 0,
    },
    {
      id: 'cat_inst_gold_250',
      sectionId: STORE_SECTION_IDS.instant,
      title: 'قهوه فوری گلد ویژه - ۲۵۰ گرم',
      subtitle: 'فریز درای معطر با تلخی ملایم',
      description:
        'قهوه فوری گلد با بافت کریستالی، عطر لطیف و حلالیت سریع در آب داغ و شیر. مناسب مصرف روزانه خانه و محیط کار.',
      unitLabel: 'بسته ۲۵۰ گرمی',
      price: 620000,
      stockCount: 35,
      trackStock: true,
      imageUrl: null,
      badgeText: 'پرفروش',
      isFeatured: true,
      isActive: true,
      sortOrder: 1,
    },
    {
      id: 'cat_inst_gold_500',
      sectionId: STORE_SECTION_IDS.instant,
      title: 'قهوه فوری گلد ویژه - ۵۰۰ گرم',
      subtitle: 'فریز درای معطر با تلخی ملایم',
      description:
        'قهوه فوری گلد با بافت کریستالی، عطر لطیف و حلالیت سریع در آب داغ و شیر. مناسب مصرف روزانه خانه و محیط کار.',
      unitLabel: 'بسته ۵۰۰ گرمی',
      price: 1180000,
      stockCount: 25,
      trackStock: true,
      imageUrl: null,
      badgeText: 'پرفروش',
      isFeatured: true,
      isActive: true,
      sortOrder: 2,
    },
    {
      id: 'cat_inst_classic_100',
      sectionId: STORE_SECTION_IDS.instant,
      title: 'قهوه فوری کلاسیک - ۱۰۰ گرم',
      subtitle: 'طعمی گرم، گیرا و اقتصادی',
      description:
        'انتخاب محبوب طرفداران قهوه فوری با کافئین متعادل و طعم کلاسیک برشته.',
      unitLabel: 'بسته ۱۰۰ گرمی',
      price: 210000,
      stockCount: 55,
      trackStock: true,
      imageUrl: null,
      badgeText: 'اقتصادی',
      isFeatured: true,
      isActive: true,
      sortOrder: 3,
    },
    {
      id: 'cat_inst_classic_250',
      sectionId: STORE_SECTION_IDS.instant,
      title: 'قهوه فوری کلاسیک - ۲۵۰ گرم',
      subtitle: 'طعمی گرم، گیرا و اقتصادی',
      description:
        'انتخاب محبوب طرفداران قهوه فوری با کافئین متعادل و طعم کلاسیک برشته.',
      unitLabel: 'بسته ۲۵۰ گرمی',
      price: 460000,
      stockCount: 45,
      trackStock: true,
      imageUrl: null,
      badgeText: 'اقتصادی',
      isFeatured: true,
      isActive: true,
      sortOrder: 4,
    },
    {
      id: 'cat_inst_classic_500',
      sectionId: STORE_SECTION_IDS.instant,
      title: 'قهوه فوری کلاسیک - ۵۰۰ گرم',
      subtitle: 'طعمی گرم، گیرا و اقتصادی',
      description:
        'انتخاب محبوب طرفداران قهوه فوری با کافئین متعادل و طعم کلاسیک برشته.',
      unitLabel: 'بسته ۵۰۰ گرمی',
      price: 870000,
      stockCount: 30,
      trackStock: true,
      imageUrl: null,
      badgeText: 'اقتصادی',
      isFeatured: true,
      isActive: true,
      sortOrder: 5,
    },
    {
      id: 'cat_inst_mix_100',
      sectionId: STORE_SECTION_IDS.instant,
      title: 'کافی‌میکس ۳ در ۱ کافه راز - ۱۰۰ گرم',
      subtitle: 'شیرین و خامه‌ای، آماده در ۱۰ ثانیه',
      description:
        'ترکیب متعادل قهوه فوری، خامه غیرلبنی و شکر با غلظت عالی برای همراهی در سفر و محل کار.',
      unitLabel: 'بسته ۱۰۰ گرمی',
      price: 165000,
      stockCount: 60,
      trackStock: true,
      imageUrl: null,
      badgeText: null,
      isFeatured: true,
      isActive: true,
      sortOrder: 6,
    },
    {
      id: 'cat_inst_mix_250',
      sectionId: STORE_SECTION_IDS.instant,
      title: 'کافی‌میکس ۳ در ۱ کافه راز - ۲۵۰ گرم',
      subtitle: 'شیرین و خامه‌ای، آماده در ۱۰ ثانیه',
      description:
        'ترکیب متعادل قهوه فوری، خامه غیرلبنی و شکر با غلظت عالی برای همراهی در سفر و محل کار.',
      unitLabel: 'بسته ۲۵۰ گرمی',
      price: 360000,
      stockCount: 50,
      trackStock: true,
      imageUrl: null,
      badgeText: null,
      isFeatured: true,
      isActive: true,
      sortOrder: 7,
    },
    {
      id: 'cat_inst_mix_500',
      sectionId: STORE_SECTION_IDS.instant,
      title: 'کافی‌میکس ۳ در ۱ کافه راز - ۵۰۰ گرم',
      subtitle: 'شیرین و خامه‌ای، آماده در ۱۰ ثانیه',
      description:
        'ترکیب متعادل قهوه فوری، خامه غیرلبنی و شکر با غلظت عالی برای همراهی در سفر و محل کار.',
      unitLabel: 'بسته ۵۰۰ گرمی',
      price: 680000,
      stockCount: 40,
      trackStock: true,
      imageUrl: null,
      badgeText: null,
      isFeatured: true,
      isActive: true,
      sortOrder: 8,
    },
    {
      id: 'cat_pow_hotchoc_500',
      sectionId: STORE_SECTION_IDS.powders,
      title: 'پودر هات‌چاکلت ویژه کافه‌ای',
      subtitle: 'غلیظ با عطر کاکائوی خالص',
      description:
        'پودر هات‌چاکلت با بافت مخملی و طعم غنی کاکائو، مناسب سرو با شیر داغ یا آب جوش.',
      unitLabel: 'بسته ۵۰۰ گرمی',
      price: 380000,
      stockCount: 30,
      trackStock: true,
      imageUrl: null,
      badgeText: 'ویژه',
      isFeatured: false,
      isActive: true,
      sortOrder: 0,
    },
    {
      id: 'cat_pow_cappuccino_500',
      sectionId: STORE_SECTION_IDS.powders,
      title: 'پودر کاپوچینو فوم‌دار',
      subtitle: 'کف ضخیم و رایحه دلپذیر قهوه',
      description:
        'پودر کاپوچینو فوری با فوم خامه‌ای پایدار و عطر متعادل برای پذیرایی سریع.',
      unitLabel: 'بسته ۵۰۰ گرمی',
      price: 340000,
      stockCount: 30,
      trackStock: true,
      imageUrl: null,
      badgeText: null,
      isFeatured: false,
      isActive: true,
      sortOrder: 1,
    },
    {
      id: 'cat_pow_masala_500',
      sectionId: STORE_SECTION_IDS.powders,
      title: 'پودر چای ماسالا معطر',
      subtitle: 'ادویه هندی اصیل و طبع گرم',
      description:
        'ترکیبی خوش‌عطر از دارچین، هل، زنجبیل، میخک و چای سیاه با بافت کرمی و آرام‌بخش.',
      unitLabel: 'بسته ۵۰۰ گرمی',
      price: 410000,
      stockCount: 25,
      trackStock: true,
      imageUrl: null,
      badgeText: 'جدید',
      isFeatured: false,
      isActive: true,
      sortOrder: 2,
    },
  ]);

  await db.insert(users).values([
    {
      id: 'usr_default_1',
      name: 'علیرضا شفیعی',
      phone: '09121112233',
      createdAt: new Date('2026-05-30T10:15:00.000Z'),
      address: 'تهران، میدان ونک، خیابان گاندی، کوچه چهارم، پلاک ۱۲، واحد ۳',
    },
    {
      id: 'usr_default_2',
      name: 'سارا فلاحی',
      phone: '09354445566',
      createdAt: new Date('2026-05-29T18:40:00.000Z'),
      address: 'شیراز، بلوار ارم، کوچه بنفشه، ساختمان طلوع، طبقه همکف',
    },
  ]);

  await db.insert(coupons).values([
    {
      id: 'cp_direct_spring',
      code: 'SPRING10',
      type: 'product_direct',
      scope: 'espresso',
      discountType: 'percentage',
      discountValue: 10,
      productId: mainProductId,
      isActive: true,
      allowStacking: false,
    },
    {
      id: 'cp_cond_bulk',
      code: 'BULK5KG',
      type: 'conditional',
      scope: 'espresso',
      discountType: 'percentage',
      discountValue: 15,
      minWeightGrams: 5000,
      productId: mainProductId,
      isActive: true,
      allowStacking: false,
    },
    {
      id: 'cp_user_code_raz',
      code: 'RAZ2026',
      type: 'user_code',
      scope: 'all',
      discountType: 'fixed',
      discountValue: 50000,
      isActive: true,
      allowStacking: false,
    },
  ]);

  await db.insert(orders).values([
    {
      id: 'ORD-9824',
      userId: 'usr_default_1',
      couponId: 'cp_direct_spring',
      customerName: 'علیرضا شفیعی',
      customerPhone: '09121112233',
      customerAddress:
        'تهران، میدان ونک، خیابان گاندی، کوچه چهارم، پلاک ۱۲، واحد ۳',
      destination: 'tehran',
      paymentMethod: 'cod',
      paymentStatus: 'cod',
      shippingFee: 0,
      createdAt: new Date('2026-05-30T10:15:00.000Z'),
      status: 'completed',
      finalPrice: 3600000,
    },
    {
      id: 'ORD-7612',
      userId: 'usr_default_2',
      couponId: 'cp_direct_spring',
      customerName: 'سارا فلاحی',
      customerPhone: '09354445566',
      customerAddress: 'شیراز، بلوار ارم، کوچه بنفشه، ساختمان طلوع، طبقه همکف',
      destination: 'other',
      paymentMethod: 'online',
      paymentStatus: 'unpaid',
      postalCode: '7145698231',
      shippingFee: 0,
      createdAt: new Date('2026-05-29T18:40:00.000Z'),
      status: 'unreviewed',
      finalPrice: 1980000,
    },
  ]);

  await db.insert(orderItems).values([
    {
      id: 'item_9824_1',
      orderId: 'ORD-9824',
      itemType: 'custom_blend',
      sectionId: STORE_SECTION_IDS.espresso,
      productId: mainProductId,
      catalogItemId: null,
      itemTitle: 'قهوه فله میکس ویژه اسپرسو',
      unitLabel: '۱,۰۰۰ گرم',
      weightGrams: 1000,
      quantity: 2,
      blend: '۵۰٪ روبوستا / ۵۰٪ عربیکا',
      grind: 'آسیاب اسپرسو (دستگاه برقی)',
      arabicaPctSnapshot: 50,
      robustaPctSnapshot: 50,
      unitPrice: 1800000,
      lineTotal: 3600000,
    },
    {
      id: 'item_7612_1',
      orderId: 'ORD-7612',
      itemType: 'custom_blend',
      sectionId: STORE_SECTION_IDS.espresso,
      productId: mainProductId,
      catalogItemId: null,
      itemTitle: 'قهوه فله میکس ویژه اسپرسو',
      unitLabel: '۵۰۰ گرم',
      weightGrams: 500,
      quantity: 2,
      blend: '۱۰۰٪ عربیکا',
      grind: 'دانه کامل (آسیاب نشده)',
      arabicaPctSnapshot: 100,
      robustaPctSnapshot: 0,
      unitPrice: 990000,
      lineTotal: 1980000,
    },
  ]);

  await db.insert(comments).values([
    {
      id: 'comm_1',
      productId: mainProductId,
      userId: 'usr_default_1',
      firstName: 'سهراب',
      rating: 5,
      commentText:
        'کیفیت طعم و یکدستی دانه‌ها عالی بود. برای کافه سفارش دادم و مشتری‌ها واقعاً از غلظت قهوه و طعم یاد شکلاتی راضی هستند.',
      createdAt: new Date('2026-05-20T14:30:00.000Z'),
      status: 'approved',
      parentCommentId: null,
    },
    {
      id: 'comm_1_reply',
      productId: mainProductId,
      userId: null,
      firstName: 'پشتیبان کافه راز',
      rating: null,
      commentText:
        'سلام جناب کریمی عزیز، خوشحالیم که پکیج قهوه کافه راز رضایت مشتریان ارزشمند شما را به همراه داشته است.',
      createdAt: new Date('2026-05-21T09:15:00.000Z'),
      status: 'approved',
      parentCommentId: 'comm_1',
    },
    {
      id: 'comm_2',
      productId: mainProductId,
      userId: null,
      firstName: 'مریم',
      rating: 4,
      commentText:
        'عطر قهوه فوق‌العاده است. برای موکاپات روگازی آسیاب گرفتم و واقعاً طعم غلیظ و مناسبی داره. بسته‌بندی هم کاملاً پلمپ و مرتب بود.',
      createdAt: new Date('2026-05-18T11:20:00.000Z'),
      status: 'approved',
      parentCommentId: null,
    },
  ]);

  await db.insert(options).values([
    {
      key: 'admin_credentials',
      value: {
        username: 'admin',
        passwordHash: await hashPasswordAsync(effectiveAdminPassword),
        sessionVersion: generateId('sv'),
      },
    },
    {
      key: 'site_content',
      value: DEFAULT_SITE_CONTENT,
    },
    {
      key: 'site_faq',
      value: DEFAULT_FAQS,
    },
    {
      key: 'free_shipping_enabled',
      value: DEFAULT_FREE_SHIPPING_ENABLED,
    },
    {
      key: 'free_shipping_min_amount',
      value: DEFAULT_FREE_SHIPPING_MIN_AMOUNT,
    },
  ]);

  console.log('✅ Cafe Raz v2 database seeded successfully!');
}

main()
  .catch((err) => {
    console.error('❌ Database seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
