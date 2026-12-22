import 'dotenv/config';
import { db, pool } from './index';
import {
  products,
  pricing,
  users,
  orders,
  orderItems,
  coupons,
  couponUsages,
  comments,
  options,
  otpRecords,
} from './schema';
import { generateId, hashPasswordAsync } from '../utils/crypto';
import { DEFAULT_SITE_CONTENT } from '../../app/domain/content.schema';
import {
  DEFAULT_PRODUCT_PRICING,
  DEFAULT_STOCK_GRAMS,
  DEFAULT_TEHRAN_DELIVERY_FEE,
  DEFAULT_OTHER_CITIES_DELIVERY_FEE,
  DEFAULT_FREE_SHIPPING_MIN_WEIGHT_GRAMS,
} from '../../app/domain/product.schema';
import { DEFAULT_FAQS } from '../../app/domain/faq.schema';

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

  console.log('🌱 Starting Cafe Raz database seed with Drizzle ORM...');

  await db.delete(otpRecords);
  await db.delete(options);
  await db.delete(couponUsages);
  await db.delete(orderItems);
  await db.delete(orders);
  await db.delete(coupons);
  await db.delete(comments);
  await db.delete(pricing);
  await db.delete(users);
  await db.delete(products);

  const mainProductId = 'prod_coffee_bulk_01';

  await db.insert(products).values({
    id: mainProductId,
    name: 'قهوه فله میکس ویژه اسپرسو',
    description:
      'ترکیبی اقتصادی و باکیفیت از دانه‌های مرغوب عربیکا و روبوستا با طعم یاد متعادل و قیمتی فراتر از انتظار. ایده‌آل برای مصارف روزانه خانگی، کافه‌ها و ادارات.',
    stockGrams: DEFAULT_STOCK_GRAMS,
    isActive: true,
  });

  await db.insert(pricing).values({
    id: 'prc_main_01',
    productId: mainProductId,
    pricePerKgArabica: DEFAULT_PRODUCT_PRICING.pricePerKgArabica,
    pricePerKgRobusta: DEFAULT_PRODUCT_PRICING.pricePerKgRobusta,
  });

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
      tehranZone: null,
      paymentMethod: 'cod',
      paymentStatus: 'cod',
      shippingFee: DEFAULT_TEHRAN_DELIVERY_FEE,
      createdAt: new Date('2026-05-30T10:15:00.000Z'),
      status: 'completed',
      finalPrice: 3600000 + DEFAULT_TEHRAN_DELIVERY_FEE,
    },
    {
      id: 'ORD-7612',
      userId: 'usr_default_2',
      couponId: 'cp_direct_spring',
      customerName: 'سارا فلاحی',
      customerPhone: '09354445566',
      customerAddress: 'شیراز، بلوار ارم، کوچه بنفشه، ساختمان طلوع، طبقه همکف',
      destination: 'other',
      tehranZone: null,
      paymentMethod: 'online',
      paymentStatus: 'unpaid',
      postalCode: '7145698231',
      shippingFee: DEFAULT_OTHER_CITIES_DELIVERY_FEE,
      createdAt: new Date('2026-05-29T18:40:00.000Z'),
      status: 'unreviewed',
      finalPrice: 1980000 + DEFAULT_OTHER_CITIES_DELIVERY_FEE,
    },
  ]);

  await db.insert(orderItems).values([
    {
      id: 'item_9824_1',
      orderId: 'ORD-9824',
      productId: mainProductId,
      weightGrams: 1000,
      quantity: 2,
      blend: '۵۰٪ روبوستا / ۵۰٪ عربیکا',
      grind: 'آسیاب اسپرسو (دستگاه برقی)',
      price: 1800000,
    },
    {
      id: 'item_7612_1',
      orderId: 'ORD-7612',
      productId: mainProductId,
      weightGrams: 500,
      quantity: 2,
      blend: '۱۰۰٪ عربیکا',
      grind: 'دانه کامل (آسیاب نشده)',
      price: 990000,
    },
  ]);

  await db.insert(coupons).values([
    {
      id: 'cp_direct_spring',
      code: 'SPRING10',
      type: 'product_direct',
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
      discountType: 'fixed',
      discountValue: 50000,
      isActive: true,
      allowStacking: false,
    },
  ]);

  await db.insert(comments).values([
    {
      id: 'comm_1',
      productId: mainProductId,
      userId: 'usr_default_1',
      firstName: 'سهراب',
      lastName: 'کریمی',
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
      lastName: '',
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
      lastName: 'احمدی',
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
      key: 'tehran_delivery_fee',
      value: DEFAULT_TEHRAN_DELIVERY_FEE,
    },
    {
      key: 'other_cities_delivery_fee',
      value: DEFAULT_OTHER_CITIES_DELIVERY_FEE,
    },
    {
      key: 'free_shipping_min_weight_grams',
      value: DEFAULT_FREE_SHIPPING_MIN_WEIGHT_GRAMS,
    },
  ]);

  console.log('✅ Cafe Raz database seeded successfully!');
}

main()
  .catch((err) => {
    console.error('❌ Database seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
