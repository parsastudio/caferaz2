import { z } from 'zod';

export const BlendProfileSchema = z
  .object({
    robusta: z.number().min(0).max(100),
    arabica: z.number().min(0).max(100),
    caffeine: z.number().min(0).max(100),
    body: z.number().min(0).max(100),
    aroma: z.number().min(0).max(100),
    label: z.string(),
  })
  .refine((data) => Math.abs(data.arabica + data.robusta - 100) < 0.001, {
    message: 'مجموع درصد عربیکا و روبوستا باید دقیقاً ۱۰۰ باشد.',
  });

export const SiteUspItemSchema = z.object({
  id: z.string(),
  icon: z.string(),
  title: z.string(),
  description: z.string(),
});

export const SiteBlendItemSchema = z.object({
  value: z.string(),
  desc: z.string(),
  profile: BlendProfileSchema,
});

export const SiteGrindItemSchema = z.object({
  value: z.string(),
  desc: z.string(),
});

function createStringRecordSchema<T extends Record<string, string>>(defaults: T) {
  const shape = {} as { [K in keyof T]: z.ZodString };
  for (const key of Object.keys(defaults) as (keyof T)[]) {
    shape[key] = z.string();
  }
  return z.object(shape);
}

const DEFAULT_LAYOUT_STRINGS = {
  brandName: 'کافه راز',
  brandSubtitle: 'عرضه مستقیم و پخش عمده قهوه فله باکیفیت',
  footerAbout:
    'کافه راز یک فروشگاه مستقیم برای خرید قهوه فله باکیفیت و مقرون‌به‌صرفه است. ما با حذف واسطه‌ها، انواع میکس‌های قهوه را با قیمت بسیار منصفانه، کیفیت مناسب و ارسال سریع به دست شما می‌رسانیم.',
  eitaaButton: 'کانال رسمی ایتا',
  contactHeading: 'تماس و اطلاعات ارتباطی',
  phonesLabel: 'پشتیبانی:',
  address: 'تهران، کافه راز',
  eitaa: 'https://eitaa.com/cafe_raz',
  website: 'https://caferaz.ir',
  securePaymentTitle: 'پرداخت امن',
  securePaymentSub: 'در محل خریدار',
  originalQualityTitle: 'ضمانت اصالت',
  originalQualitySub: '۱۰۰٪ دانه باکیفیت',
  copyrightText: 'کلیه حقوق این وب‌سایت متعلق به مجموعه کافه راز می‌باشد. ©',
  homeButton: 'صفحه اصلی',
  profileButton: 'مشاهده پیشخوان کاربری',
  logoutTitle: 'خروج از حساب',
  welcomeText: 'خوش آمدید،',
  loyalCustomerText: 'همراه وفادار کافه راز',
  currentOrderText: 'سفارش جاری',
  currentOrderAlertText: 'سفارش جاری شما در حال آماده‌سازی است',
};

const DEFAULT_HERO_STRINGS = {
  ratingText: '۴.۹ از ۵ (از میان ۸۴ رای مشتریان)',
  fallbackVisualText: 'تصویر پیش‌فرض بسته‌بندی فله کافه راز',
  fastShippingText: 'ارسال سریع و مطمئن',
  qualityGuaranteeText: 'تضمین کیفیت دانه',
  sealedPackageText: 'بسته‌بندی استاندارد و پلمپ',
};

const DEFAULT_PRODUCT_STRINGS = {
  weightStepTitle: 'انتخاب وزن بسته‌بندی:',
  customWeightLabel: 'اندازه دلخواه',
  customWeightInputLabel: 'وزن مورد نظر خود را به گرم (حداقل ۵۰۰ گرم) وارد کنید:',
  customWeightUnit: 'گرم',
  customWeightEquiv: 'معادل',
  blendStepTitle: 'درصد ترکیب دانه‌ها (بلند):',
  blendProfileTitle: 'شناسنامه طعمی و ویژگی‌های ترکیب',
  caffeineLabel: 'کافئین و انرژی',
  bodyLabel: 'غلظت و تنواری (Body)',
  aromaLabel: 'اسیدیته و عطر (Aroma)',
  robustaLabel: 'روبوستا',
  arabicaLabel: 'عربیکا',
  grindStepTitle: 'نوع آسیاب دانه قهوه:',
  quantityStepTitle: 'تعداد بسته‌های مورد نیاز:',
  multiPackAddedHeader: 'بسته‌های اضافه‌شده به این سفارش:',
  multiPackNextHint: 'اکنون ترکیب بسته بعدی را انتخاب کنید',
  multiPackSubHint: 'می‌توانید چند بسته با ترکیب یا آسیاب متفاوت در یک سفارش داشته باشید.',
  addDifferentPackButton: 'افزودن بسته با ترکیب دیگر',
  removePackTitle: 'حذف این بسته',
  nextPackStepPrefix: 'تعداد بسته',
  nextPackStepSuffix: '(با ترکیب فعلی):',
  stockWarningText: 'تنها چند بسته دیگر در انبار باقی مانده است!',
  pricePayableLabel: 'مبلغ قابل پرداخت نهایی:',
  freeShippingSubLabel: 'امکان ارسال رایگان در خریدهای حجمی و پرداخت در محل (تهران)',
  freeShippingUnlockedText: '🎉 سفارش شما شامل ارسال کاملاً رایگان است!',
  freeShippingThresholdPrefix: 'ارسال رایگان برای سفارش‌های بالای',
  freeShippingThresholdSuffix: 'کیلوگرم',
  discountBadge: 'تخفیف',
  currency: 'تومان',
  orderCheckoutButton: 'ثبت سفارش و تسویه حساب',
  outOfStockButton: 'موجودی انبار برای این وزن و تعداد کافی نیست',
  mobileQuickOrderButton: 'ثبت فوری سفارش',
  mobileOutOfStockButton: 'ناموجود',
  commentsTabLabel: 'نظرات مشتریان',
  descriptionTabLabel: 'توضیحات تخصصی محصول',
  commentsSectionTitle: 'نظرات و پرسش‌های کاربران',
  newCommentButton: 'ثبت دیدگاه جدید',
  emptyCommentsText: 'تاکنون دیدگاهی ثبت نشده است. اولین دیدگاه را شما ثبت کنید!',
  noDescriptionText: 'توضیحات تکمیلی برای این محصول ثبت نشده است.',
  pendingCommentBadge: 'در انتظار تایید',
  replyButtonText: 'پاسخ به این نظر',
  newCommentModalTitle: 'ثبت دیدگاه جدید',
  replyCommentModalTitle: 'ثبت پاسخ به دیدگاه',
  commentModalDesc: 'دیدگاه‌ها پس از تایید مدیر بر روی وبسایت نمایش داده می‌شوند.',
  commentSuccessNotice: 'دیدگاه شما ثبت گردید.',
  commentSuccessDismiss: 'متوجه شدم',
  commentNameLabel: 'نام شما',
  commentNamePlaceholder: 'مثال: مریم',
  commentPhoneLabel: 'شماره موبایل (اختیاری)',
  commentPhonePlaceholder: '09123456789',
  commentRatingLabel: 'امتیاز شما به کیفیت قهوه:',
  commentTextLabel: 'متن دیدگاه',
  commentTextPlaceholder: 'دیدگاه خود را اینجا یادداشت کنید...',
  commentCancelButton: 'انصراف',
  commentSubmitButton: 'ارسال دیدگاه',
  commentSubmittingButton: 'در حال ثبت...',
};

const DEFAULT_FAQ_HEADER_STRINGS = {
  badge: 'پاسخ به ابهامات شما',
  title: 'سوالات متداول مشتریان',
  description:
    'پاسخ به رایج‌ترین پرسش‌های ثبت سفارش، نوع ارسال و فرآیند دم‌آوری قهوه‌های کافه راز.',
};

const DEFAULT_CHECKOUT_STRINGS = {
  modalTitle: 'ثبت نهایی سفارش خرید قهوه',
  modalSuccessTitle: 'ثبت موفقیت‌آمیز سفارش',
  userInfoStepDesc: 'اطلاعات خریدار',
  shippingStepDesc: 'اطلاعات ارسال و پرداخت',
  otpStepDesc: 'تایید شماره تماس',
  successStepDesc: 'سفارش شما با موفقیت ثبت شد',
  summaryHeading: 'مشخصات قهوه انتخابی شما',
  packageCountUnit: 'بسته',
  packageWeightUnit: 'گرم',
  totalWeightLabel: 'وزن کل سفارش:',
  packItemPrefix: 'بسته',
  roastGuaranteePrefix: 'تضمین تازگی رست:',
  quickLoginBoxTitle: 'ورود سریع به حساب کاربری',
  quickLoginBoxDesc: 'کافیست شماره همراه خود را برای ورود سریع وارد کنید.',
  firstNameLabel: 'نام',
  firstNamePlaceholder: 'مثال: رضا',
  lastNameLabel: 'نام خانوادگی',
  lastNamePlaceholder: 'مثال: کریمی',
  phoneLabel: 'شماره موبایل',
  phonePlaceholder: '09123456789',
  switchToRegisterText: 'ایجاد حساب کاربری جدید (ثبت‌نام)',
  switchToLoginText: 'از قبل اکانت دارید؟ برای ورود سریع کلیک کنید',
  cancelButton: 'انصراف',
  nextStepButton: 'مرحله بعد',
  checkingButton: 'بررسی...',
  totalInvoiceAmountLabel: 'مبلغ کل فاکتور:',
  deliveryAreaLabel: 'محدوده تحویل سفارش:',
  destinationTehranTitle: 'داخل تهران',
  destinationTehranSubPrefix: 'پیک تهران',
  destinationOtherTitle: 'سایر شهرها',
  destinationOtherSubPrefix: 'پست پیشتاز',
  freeShippingByWeightBadge: 'ارسال رایگان حجمی 🎉',
  shippingAddressLabel: 'آدرس دقیق محل تحویل',
  tehranAddressPlaceholder: 'تهران، منطقه/محله، خیابان، کوچه، پلاک، واحد...',
  shippingAddressPlaceholder: 'استان، شهر، خیابان، کوچه، پلاک، واحد...',
  postalCodeLabel: 'کد پستی ۱۰ رقمی:',
  postalCodePlaceholder: 'مثال: ۱۲۳۴۵۶۷۸۹۰',
  paymentMethodLabel: 'شیوه پرداخت',
  codPaymentTitle: 'پرداخت در محل',
  codPaymentSub: 'هنگام تحویل پیک',
  onlinePaymentTitle: 'پرداخت آنلاین',
  onlinePaymentSub: 'کارت‌های شتاب',
  onlineOnlyOtherCitiesTitle: 'پرداخت آنلاین اینترنتی',
  onlineOnlyOtherCitiesSub: 'ارسال با پست پیشتاز اداره پست با تسویه فوری شتاب',
  couponPromptLabel: 'کد تخفیف دارید؟',
  couponPlaceholder: 'مثال: RAZ2026',
  applyCouponButton: 'اعمال کد',
  applyingCouponButton: 'بررسی...',
  removeCouponButton: 'حذف کوپن',
  couponSuccessPrefix: 'تخفیف اعمال شد به مبلغ',
  breakdownTitle: 'ریز محاسبات فاکتور سفارش:',
  basePriceLabel: 'قیمت پایه کالا:',
  directDiscountLabel: 'تخفیف مستقیم فروشگاه:',
  conditionalDiscountLabel: 'تخفیف خرید حجمی:',
  userCouponDiscountPrefix: 'کد تخفیف خریدار',
  shippingCostLabel: 'هزینه ارسال:',
  freeShippingValue: 'رایگان (سفارش حجمی) 🎉',
  finalPayableLabel: 'مبلغ نهایی قابل پرداخت:',
  codTrustNotice:
    'بدون نیاز به کارت بانکی: هزینه را پس از تحویل و بررسی ظاهر پلمپ بسته پرداخت کنید.',
  payableAmountPrefix: 'مبلغ قابل پرداخت:',
  backButton: 'بازگشت',
  completeOrderButton: 'ثبت نهایی و تکمیل سفارش',
  getOtpCodeButton: 'دریافت کد تایید',
  submittingButton: 'در حال ثبت...',
  otpModalHeading: 'کد تایید پیامک‌شده را وارد کنید',
  otpNoticePrefix: 'کد تایید ۴ رقمی برای شماره ارسال گردید:',
  resendCountdownPrefix: 'امکان ارسال مجدد کد در:',
  resendButtonText: 'ارسال مجدد کد تایید',
  editDetailsButton: 'ویرایش',
  verifyAndSubmitButton: 'تایید نهایی و ثبت',
  verifyingButton: 'درحال بررسی...',
  orderSuccessHeading: 'سفارش شما با موفقیت ثبت شد!',
  trackingCodePrefix: 'کد پیگیری سفارش:',
  invoiceSummaryHeading: 'خلاصه فاکتور سفارش',
  receiverLabel: 'تحویل‌گیرنده:',
  contactPhoneLabel: 'شماره تماس:',
  packWeightLabel: 'وزن بسته‌بندی:',
  quantityLabel: 'تعداد بسته:',
  roastFreshnessLabel: 'کیفیت و تازگی رست:',
  deliveryMethodLabel: 'شیوه تحویل:',
  onlinePaidAmountLabel: 'مبلغ تسویه آنلاین:',
  invoiceAmountLabel: 'مبلغ فاکتور کالا:',
  codAmountLabel: 'هزینه پرداخت در محل:',
  successNoticeText:
    'رست تخصصی و بسته‌بندی نهایی بر اساس ویژگی‌های سفارشی شما با موفقیت ثبت گردید. به زودی پشتیبانان ما جهت ارسال بسته با شما تماس خواهند گرفت.',
  profileRedirectButton: 'مشاهده وضعیت آنلاین سفارش در پیشخوان کاربری',
  closeModalButton: 'بستن پنجره سفارش',
};

const DEFAULT_AUTH_STRINGS = {
  loginTab: 'ورود سریع',
  registerTab: 'ثبت‌نام جدید',
  phoneLabel: 'شماره تلفن همراه',
  phonePlaceholder: '09123456789',
  nameLabel: 'نام و نام خانوادگی',
  namePlaceholder: 'مثال: مریم فتاحی',
  addressLabel: 'آدرس تحویل',
  addressPlaceholder: 'خیابان، کوچه، پلاک...',
  loginCta: 'دریافت کد ورود سریع',
  registerCta: 'ثبت‌نام و دریافت کد تایید',
  processingText: 'در حال پردازش...',
  registeredHint: 'این شماره از قبل ثبت شده است. به بخش ورود منتقل شدید.',
  unregisteredHint:
    'شماره همراه شما ثبت نشده است. لطفاً فرم ثبت‌نام زیر را تکمیل فرمایید.',
  otpNoticePrefix: 'کد تایید ۴ رقمی پیامکی به شماره ارسال گردید:',
  otpLabel: 'کد تایید پیامکی',
  fixDetailsButton: 'اصلاح مشخصات',
  loginFinalCta: 'ورود نهایی به پیشخوان',
  verifyingText: 'در حال بررسی...',
  loginTitle: 'ورود به پنل کاربری',
  loginSubtitle: 'جهت پیگیری آنلاین سفارشات مشخصات خود را وارد کنید',
};

const DEFAULT_PROFILE_STRINGS = {
  greetingPrefix: 'سلام',
  defaultUserName: 'کاربر گرامی',
  userPanelBadge: 'پنل کاربری راز',
  phoneLabel: 'شماره همراه:',
  joinDateLabel: 'تاریخ پیوستن:',
  logoutButton: 'خروج از حساب',
  activeOrderTitle: 'وضعیت سفارش جاری:',
  activeOrderSubtitle: 'فرآیند آماده‌سازی بر اساس ترکیب دانه‌ قهوه انتخابی شما',
  activeOrderUnreviewed: 'سفارش شما ثبت شده و در انتظار تایید مدیریت است',
  activeOrderPending: 'سفارش شما در حال آماده‌سازی است',
  activeOrderDesc:
    'سفارش شما در صف آماده‌سازی کارگاه کافه راز قرار دارد و به زودی جهت هماهنگی ارسال با شما تماس خواهیم گرفت. از شکیبایی شما سپاسگزاریم.',
  coordinationCallBadge: 'تماس هماهنگی به زودی',
  invoiceHistoryTitle: 'تاریخچه فاکتورها',
  statusCompleted: 'تکمیل و تسویه شده',
  statusPending: 'در حال آماده‌سازی',
  statusUnreviewed: 'در انتظار بررسی',
  statusCancelled: 'لغو شده',
  invoiceBlendSpecs: 'مشخصات فنی و ترکیب:',
  invoicePackagingSpecs: 'بسته‌بندی و تعداد:',
  invoiceTotalPrice: 'کل مبلغ فاکتور:',
  invoiceDeliveryAddress: 'آدرس ارسال:',
  emptyHistoryText: 'تاکنون فاکتوری برای این حساب کاربری ثبت نشده است.',
};

const DEFAULT_ERROR_STRINGS = {
  notFoundCode: 'خطای ۴۰۴',
  notFoundTitle: 'صفحه مورد نظر شما پیدا نشد!',
  notFoundDesc:
    'آدرسی که به دنبال آن هستید تغییر یافته یا به طور کلی از فروشگاه کافه راز حذف شده است.',
  notFoundHomeBtn: 'بازگشت به صفحه اصلی',
  errorTitle: 'متأسفانه خطایی در پردازش رخ داد',
  errorDesc: 'ارتباط با سرویس موقتاً با اختلال مواجه شد. لطفاً دوباره تلاش فرمایید.',
  errorRetryBtn: 'تلاش مجدد',
  widgetErrorDefault: 'خطایی در بارگذاری این بخش رخ داد.',
  widgetErrorRetry: 'تلاش مجدد',
};

export const STATIC_BLENDS: SiteBlendItem[] = [
  {
    value: '۵۰٪ روبوستا / ۵۰٪ عربیکا',
    desc: 'ترکیب متعادل، اسیدیته بسیار ملایم، بادی مناسب و عطر دلپذیر روزانه',
    profile: {
      robusta: 50,
      arabica: 50,
      caffeine: 60,
      body: 60,
      aroma: 65,
      label: 'بالانس عالی از عطر عربیکا و گیرایی روبوستا',
    },
  },
  {
    value: '۷۰٪ روبوستا / ۳۰٪ عربیکا',
    desc: 'کافئین بالا، تنواری سنگین، کرمای ضخیم و تلخی جذاب',
    profile: {
      robusta: 70,
      arabica: 30,
      caffeine: 80,
      body: 80,
      aroma: 45,
      label: 'کافئین بالا، غلظت سنگین و تلخی جذاب',
    },
  },
  {
    value: '۳۰٪ روبوستا / ۷۰٪ عربیکا',
    desc: 'اسیدیته ملایم رو به بالا، معطر و طعم یاد مرکباتی و شکلاتی',
    profile: {
      robusta: 30,
      arabica: 70,
      caffeine: 45,
      body: 45,
      aroma: 80,
      label: 'بسیار خوش‌عطر، ترشی ملایم و طعم یاد مرکباتی',
    },
  },
  {
    value: '۱۰۰٪ روبوستا',
    desc: 'بسیار سنگین، خامه ضخیم، کافئین حداکثری و بدون ترشی',
    profile: {
      robusta: 100,
      arabica: 0,
      caffeine: 95,
      body: 95,
      aroma: 25,
      label: 'کافئین فوق‌العاده بالا و خامه (کرما) ضخیم',
    },
  },
  {
    value: '۱۰۰٪ عربیکا',
    desc: 'بسیار معطر، ترشی ظریف، طعم یاد گلی و میوه‌ای تخصصی',
    profile: {
      robusta: 0,
      arabica: 100,
      caffeine: 25,
      body: 25,
      aroma: 98,
      label: 'رایحه گلی بی‌نظیر، اسیدیته شفاف و طعم تخصصی',
    },
  },
];

export const STATIC_GRINDS: SiteGrindItem[] = [
  {
    value: 'دانه کامل (آسیاب نشده)',
    desc: 'دانه‌های قهوه سالم، مناسب برای نگهداری طولانی‌مدت',
  },
  {
    value: 'آسیاب اسپرسو (دستگاه برقی)',
    desc: 'مناسب برای انواع دستگاه‌های اسپرسوساز برقی',
  },
  {
    value: 'آسیاب موکاپات (روگازی)',
    desc: 'مناسب برای دم‌آوری با قهوه‌سازهای روگازی',
  },
  {
    value: 'آسیاب قهوه ترک (جذوه)',
    desc: 'آسیاب کاملاً پودری و بسیار نرم مخصوص قهوه ترک',
  },
  {
    value: 'آسیاب فرنچ پرس (فرانسه)',
    desc: 'آسیاب درشت، مناسب برای قهوه‌ساز فرنچ پرس',
  },
];

export const SiteLayoutContentSchema = createStringRecordSchema(DEFAULT_LAYOUT_STRINGS).extend({
  phones: z.array(z.string()),
});

export const SiteHeroContentSchema = createStringRecordSchema(DEFAULT_HERO_STRINGS);

export const SiteProductContentSchema = createStringRecordSchema(DEFAULT_PRODUCT_STRINGS).extend({
  blends: z.array(SiteBlendItemSchema),
  grinds: z.array(SiteGrindItemSchema),
});

export const SiteWhyUsContentSchema = z.object({
  badge: z.string(),
  title: z.string(),
  description: z.string(),
  items: z.array(SiteUspItemSchema),
});

export const SiteFaqHeaderSchema = createStringRecordSchema(DEFAULT_FAQ_HEADER_STRINGS);
export const SiteCheckoutContentSchema = createStringRecordSchema(DEFAULT_CHECKOUT_STRINGS);
export const SiteAuthContentSchema = createStringRecordSchema(DEFAULT_AUTH_STRINGS);
export const SiteProfileContentSchema = createStringRecordSchema(DEFAULT_PROFILE_STRINGS);
export const SiteErrorContentSchema = createStringRecordSchema(DEFAULT_ERROR_STRINGS);

export const SiteContentSchema = z.object({
  layout: SiteLayoutContentSchema,
  hero: SiteHeroContentSchema,
  product: SiteProductContentSchema,
  whyUs: SiteWhyUsContentSchema,
  faqHeader: SiteFaqHeaderSchema,
  checkout: SiteCheckoutContentSchema,
  auth: SiteAuthContentSchema,
  profile: SiteProfileContentSchema,
  error: SiteErrorContentSchema,
});

const FORBIDDEN_PATH_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype']);

export const UpdateSingleContentKeySchema = z.object({
  path: z
    .string()
    .min(1, 'مسیر کلید محتوا الزامی است.')
    .max(200, 'مسیر کلید محتوا بیش از حد طولانی است.')
    .refine(
      (val) => {
        const trimmed = val.trim();
        if (!trimmed) return false;
        const segments = trimmed.split('.');
        return segments.every(
          (seg) => seg.length > 0 && !FORBIDDEN_PATH_SEGMENTS.has(seg),
        );
      },
      { message: 'مسیر کلید محتوا نامعتبر است.' },
    ),
  newValue: z.string().max(10_000, 'مقدار متن بیش از حد طولانی است.'),
  productId: z.string().optional(),
});

export const ContentCategoryTagSchema = z.object({
  id: z.string(),
  label: z.string(),
  emoji: z.string(),
});

export const FlattenedContentItemSchema = z.object({
  path: z.string(),
  value: z.string(),
  isMultiline: z.boolean(),
});

export type BlendProfile = z.infer<typeof BlendProfileSchema>;
export type SiteUspItem = z.infer<typeof SiteUspItemSchema>;
export type SiteBlendItem = z.infer<typeof SiteBlendItemSchema>;
export type SiteGrindItem = z.infer<typeof SiteGrindItemSchema>;
export type SiteLayoutContent = z.infer<typeof SiteLayoutContentSchema>;
export type SiteHeroContent = z.infer<typeof SiteHeroContentSchema>;
export type SiteProductContent = z.infer<typeof SiteProductContentSchema>;
export type SiteWhyUsContent = z.infer<typeof SiteWhyUsContentSchema>;
export type SiteFaqHeader = z.infer<typeof SiteFaqHeaderSchema>;
export type SiteCheckoutContent = z.infer<typeof SiteCheckoutContentSchema>;
export type SiteAuthContent = z.infer<typeof SiteAuthContentSchema>;
export type SiteProfileContent = z.infer<typeof SiteProfileContentSchema>;
export type SiteErrorContent = z.infer<typeof SiteErrorContentSchema>;
export type SiteContent = z.infer<typeof SiteContentSchema>;
export type UpdateSingleContentKeyInput = z.infer<typeof UpdateSingleContentKeySchema>;
export type ContentCategoryTag = z.infer<typeof ContentCategoryTagSchema>;
export type FlattenedContentItem = z.infer<typeof FlattenedContentItemSchema>;

export const CATEGORY_TAGS: ContentCategoryTag[] = [
  { id: 'product_basic', label: 'مشخصات کالا', emoji: '☕' },
  { id: 'layout', label: 'عمومی و فوتر', emoji: '⚙️' },
  { id: 'hero', label: 'بخش هیرو', emoji: '✨' },
  { id: 'config', label: 'شخصی‌سازی قهوه', emoji: '🎛️' },
  { id: 'whyUs', label: 'مزایای کافه راز', emoji: '💎' },
  { id: 'checkout', label: 'تسویه و سبد خرید', emoji: '🛍️' },
  { id: 'auth', label: 'ورود و ثبت‌نام', emoji: '🔑' },
  { id: 'profile', label: 'پیشخوان کاربری', emoji: '👤' },
  { id: 'error', label: 'پیام‌های خطا و سیستم', emoji: '⚠️' },
];

export const DEFAULT_SITE_CONTENT: SiteContent = {
  layout: {
    ...DEFAULT_LAYOUT_STRINGS,
    phones: ['09002570060', '09002570040', '021-77311806'],
  },
  hero: DEFAULT_HERO_STRINGS,
  product: {
    ...DEFAULT_PRODUCT_STRINGS,
    blends: STATIC_BLENDS,
    grinds: STATIC_GRINDS,
  },
  whyUs: {
    badge: 'ارزش خرید بالا و تحویل سریع',
    title: 'چرا خرید از کافه راز؟',
    description:
      'ما با کوتاه‌کردن مسیر عرضه و تمرکز روی کیفیت و قیمت منصفانه، لذت نوشیدن یک فنجان قهوه خوش‌طعم و اقتصادی را برای شما فراهم کرده‌ایم.',
    items: [
      {
        id: 'usp_1',
        icon: 'Coins',
        title: 'قیمت فوق‌العاده اقتصادی',
        description:
          'تأمین مستقیم قهوه با حاشیه سود حداقلی و حذف واسطه‌ها، قیمتی کاملاً رقابتی و اقتصادی‌تر از بازار را تضمین می‌کند.',
      },
      {
        id: 'usp_2',
        icon: 'MapPin',
        title: 'ارسال رایگان برای سفارش‌های حجمی',
        description:
          'با ثبت سفارش به میزان حداقل وزن تعیین‌شده، هزینه ارسال شما در سراسر تهران و شهرستان‌ها کاملاً رایگان خواهد بود.',
      },
      {
        id: 'usp_3',
        icon: 'Sliders',
        title: 'شخصی‌سازی بالانس طعمی',
        description:
          'امکان تعیین نسبت دقیق عربیکا و روبوستا برای رسیدن به تلخی، کافئین و بادی دلخواه شما.',
      },
      {
        id: 'usp_4',
        icon: 'Coffee',
        title: 'آسیاب دقیق دانه قهوه',
        description:
          'آسیاب همگن دانه‌ها متناسب با تجهیزات و روش‌های گوناگون دم‌آوری شما اعم از خانگی و صنعتی.',
      },
    ],
  },
  faqHeader: DEFAULT_FAQ_HEADER_STRINGS,
  checkout: DEFAULT_CHECKOUT_STRINGS,
  auth: DEFAULT_AUTH_STRINGS,
  profile: DEFAULT_PROFILE_STRINGS,
  error: DEFAULT_ERROR_STRINGS,
};
