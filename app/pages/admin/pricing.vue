<script setup lang="ts">
import {
  Loader2,
  Coffee,
  Flame,
  Check,
  AlertCircle,
  RotateCcw,
  Truck,
  Sparkles,
} from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

const toast = useToast();
const { mainProduct } = useSiteData();

const { data, status, error, refresh } = await useFetch<{
  product: ProductDto;
}>('/api/admin/pricing', {
  key: 'admin-pricing-data',
});

const arabicaRaw = ref<number>(DEFAULT_PRODUCT_PRICING.pricePerKgArabica);
const robustaRaw = ref<number>(DEFAULT_PRODUCT_PRICING.pricePerKgRobusta);
const stockKg = ref<number>(DEFAULT_STOCK_GRAMS / 1000);
const expectedStockGrams = ref<number | undefined>(undefined);
const tehranDeliveryFee = ref<number>(DEFAULT_TEHRAN_DELIVERY_FEE);
const otherCitiesDeliveryFee = ref<number>(DEFAULT_OTHER_CITIES_DELIVERY_FEE);
const isFreeShippingEnabled = ref<boolean>(false);
const freeShippingMinKg = ref<number>(3);
const roastDaysAgo = ref<number | ''>('');
const isSubmitting = ref(false);

function syncFormFromProduct(product: ProductDto) {
  arabicaRaw.value =
    product.pricing?.pricePerKgArabica ??
    DEFAULT_PRODUCT_PRICING.pricePerKgArabica;
  robustaRaw.value =
    product.pricing?.pricePerKgRobusta ??
    DEFAULT_PRODUCT_PRICING.pricePerKgRobusta;
  stockKg.value = Number((product.stockGrams / 1000).toFixed(3));
  expectedStockGrams.value = product.stockGrams;
  tehranDeliveryFee.value =
    product.tehranDeliveryFee ?? DEFAULT_TEHRAN_DELIVERY_FEE;
  otherCitiesDeliveryFee.value =
    product.otherCitiesDeliveryFee ?? DEFAULT_OTHER_CITIES_DELIVERY_FEE;
  isFreeShippingEnabled.value = Boolean(
    product.freeShippingMinWeightGrams &&
      product.freeShippingMinWeightGrams >= 500,
  );
  freeShippingMinKg.value = product.freeShippingMinWeightGrams
    ? Number((product.freeShippingMinWeightGrams / 1000).toFixed(3))
    : 3;
  const days = calculateDaysAgoFromGregorian(product.lastRoastDate);
  roastDaysAgo.value =
    days !== null && days >= 0 && days <= 3650 ? days : '';
}

watch(
  () => data.value?.product,
  (product) => {
    if (product) {
      syncFormFromProduct(product);
    }
  },
  { immediate: true },
);

const roastPresets = [
  { label: 'امروز', days: 0 },
  { label: '۳ روز پیش', days: 3 },
  { label: '۱ هفته پیش', days: 7 },
  { label: '۲ هفته پیش', days: 14 },
];

const freeShippingWeightPresets = [
  { label: '۱ کیلوگرم', kg: 1 },
  { label: '۲ کیلوگرم', kg: 2 },
  { label: '۳ کیلوگرم', kg: 3 },
  { label: '۵ کیلوگرم', kg: 5 },
  { label: '۱۰ کیلوگرم', kg: 10 },
];

const currentGregorianDate = computed(() =>
  roastDaysAgo.value === ''
    ? null
    : calculateGregorianDateFromDaysAgo(Number(roastDaysAgo.value)),
);

const currentJalaliDisplay = computed(() =>
  currentGregorianDate.value
    ? formatGregorianToJalaliString(currentGregorianDate.value)
    : null,
);

const roastStatus = computed(() =>
  roastDaysAgo.value === ''
    ? null
    : getRoastStatusByDaysAgo(Number(roastDaysAgo.value)),
);

function parseNumberInput(event: Event): number {
  const target = event.target as HTMLInputElement;
  const clean = sanitizeNumericString(target.value);
  return clean === '' ? 0 : parseInt(clean, 10);
}

function parseDecimalInput(event: Event): number {
  const target = event.target as HTMLInputElement;
  const normalized = toEnglishDigits(target.value)
    .replace(/[,٬\s]/g, '')
    .replace(/[٫/]/g, '.')
    .replace(/[^0-9.]/g, '');
  const parts = normalized.split('.');
  const clean =
    parts.length > 1 ? `${parts[0]}.${parts.slice(1).join('')}` : normalized;
  const parsed = parseFloat(clean);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function handleRoastDaysInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const clean = sanitizeNumericString(target.value);
  if (clean === '') {
    roastDaysAgo.value = '';
    return;
  }
  roastDaysAgo.value = Math.min(3650, Math.max(0, parseInt(clean, 10)));
}

async function handleSubmit() {
  if (!data.value?.product || isSubmitting.value) return;

  if (
    arabicaRaw.value <= 0 ||
    robustaRaw.value <= 0 ||
    stockKg.value < 0 ||
    tehranDeliveryFee.value < 0 ||
    otherCitiesDeliveryFee.value < 0
  ) {
    toast.error('لطفاً مقادیر قیمت، موجودی و کرایه معتبر وارد کنید.');
    return;
  }

  if (isFreeShippingEnabled.value && freeShippingMinKg.value < 0.5) {
    toast.error('حداقل وزن ارسال رایگان باید حداقل ۰.۵ کیلوگرم (۵۰۰ گرم) باشد.');
    return;
  }

  const computedFreeMinGrams = isFreeShippingEnabled.value
    ? Math.round(freeShippingMinKg.value * 1000)
    : null;

  isSubmitting.value = true;
  try {
    const nextStockGrams = Math.round(stockKg.value * 1000);
    const res = await $fetch<{ success: boolean; message: string }>(
      '/api/admin/pricing',
      {
        method: 'PUT',
        body: {
          productId: data.value.product.id,
          pricePerKgArabica: arabicaRaw.value,
          pricePerKgRobusta: robustaRaw.value,
          stockGrams: nextStockGrams,
          expectedStockGrams: expectedStockGrams.value,
          tehranDeliveryFee: tehranDeliveryFee.value,
          otherCitiesDeliveryFee: otherCitiesDeliveryFee.value,
          freeShippingMinWeightGrams: computedFreeMinGrams,
          lastRoastDate: currentGregorianDate.value,
        },
      },
    );

    expectedStockGrams.value = nextStockGrams;

    if (mainProduct.value && mainProduct.value.id === data.value.product.id) {
      mainProduct.value = {
        ...mainProduct.value,
        stockGrams: Math.round(stockKg.value * 1000),
        tehranDeliveryFee: tehranDeliveryFee.value,
        otherCitiesDeliveryFee: otherCitiesDeliveryFee.value,
        freeShippingMinWeightGrams: computedFreeMinGrams,
        lastRoastDate: currentGregorianDate.value,
        pricing: {
          pricePerKgArabica: arabicaRaw.value,
          pricePerKgRobusta: robustaRaw.value,
        },
      };
    }

    toast.success(
      res.message ||
        'نرخ‌های پایه، موجودی انبار، کرایه پیک و تاریخ رست ذخیره شدند.',
    );
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در ثبت تغییرات.'));
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="max-w-2xl mx-auto space-y-6 text-right" dir="rtl">
    <div>
      <h1 class="text-2xl font-black text-stone-100">
        تنظیمات تخصصی و قیمت‌گذاری
      </h1>
      <p class="text-xs text-stone-400 mt-1">
        به‌روزرسانی مشخصات کالا و نرخ‌های مرجع عربیکا و روبوستا
      </p>
    </div>

    <div v-if="status === 'pending' && !data" class="space-y-4">
      <BaseSkeleton class="h-80 w-full rounded-3xl" />
    </div>

    <div
      v-else-if="error && !data"
      class="bg-stone-900/40 border border-stone-800 rounded-2xl p-8 text-center space-y-4"
    >
      <AlertCircle class="w-8 h-8 text-red-400 mx-auto" />
      <p class="text-xs font-bold text-stone-300">
        خطا در بارگذاری اطلاعات قیمت‌گذاری.
      </p>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
        تلاش مجدد
      </BaseButton>
    </div>

    <SectionErrorBoundary
      v-else-if="data?.product"
      fallback-message="خطایی در نمایش فرم قیمت‌گذاری رخ داد."
    >
      <div
        class="bg-stone-900/30 border border-stone-800 p-6 rounded-3xl space-y-6"
      >
        <div
          class="bg-gold-500/5 border border-gold-500/20 p-4 rounded-2xl flex items-center gap-3"
        >
          <div
            class="w-10 h-10 rounded-xl bg-gold-500/10 text-gold-500 flex items-center justify-center text-lg shrink-0"
          >
            <Coffee class="w-5 h-5" />
          </div>
          <div>
            <span class="text-[10px] text-stone-400 block font-bold">
              تنظیمات نرخ‌های پایه، موجودی انبار و کرایه پیک:
            </span>
            <span class="text-sm font-black text-stone-200">
              {{ data.product.name }}
            </span>
          </div>
        </div>

        <form class="space-y-6" @submit.prevent="handleSubmit">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-2 text-right">
              <label class="text-xs font-bold text-stone-300 block">
                قیمت هر کیلوگرم عربیکا (تومان):
              </label>
              <input
                type="text"
                inputmode="numeric"
                :value="formatPersianNumber(arabicaRaw)"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-2xl px-4 py-3 text-base text-gold-400 outline-none transition-all font-black text-center font-sans"
                @input="arabicaRaw = parseNumberInput($event)"
              />
            </div>

            <div class="space-y-2 text-right">
              <label class="text-xs font-bold text-stone-300 block">
                قیمت هر کیلوگرم روبوستا (تومان):
              </label>
              <input
                type="text"
                inputmode="numeric"
                :value="formatPersianNumber(robustaRaw)"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-2xl px-4 py-3 text-base text-gold-400 outline-none transition-all font-black text-center font-sans"
                @input="robustaRaw = parseNumberInput($event)"
              />
            </div>

            <div class="space-y-2 text-right sm:col-span-2">
              <label class="text-xs font-bold text-stone-300 block">
                موجودی فیزیکی کل انبار (کیلوگرم):
              </label>
              <input
                type="text"
                inputmode="decimal"
                :value="toPersianDigits(stockKg)"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-2xl px-4 py-3 text-base text-gold-400 outline-none transition-all font-black text-center font-sans"
                @input="stockKg = parseDecimalInput($event)"
              />
            </div>

            <div class="space-y-2 text-right">
              <label class="text-xs font-bold text-stone-300 block">
                هزینه ارسال داخل تهران (تومان):
              </label>
              <input
                type="text"
                inputmode="numeric"
                :value="formatPersianNumber(tehranDeliveryFee)"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-2xl px-4 py-3 text-base text-gold-400 outline-none transition-all font-black text-center font-sans"
                @input="tehranDeliveryFee = parseNumberInput($event)"
              />
            </div>

            <div class="space-y-2 text-right">
              <label class="text-xs font-bold text-stone-300 block">
                هزینه ارسال خارج از تهران / شهرستان (تومان):
              </label>
              <input
                type="text"
                inputmode="numeric"
                :value="formatPersianNumber(otherCitiesDeliveryFee)"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-2xl px-4 py-3 text-base text-gold-400 outline-none transition-all font-black text-center font-sans"
                @input="otherCitiesDeliveryFee = parseNumberInput($event)"
              />
            </div>

            <!-- کارت هوشمند ارسال رایگان بر اساس وزن -->
            <div
              class="space-y-3.5 text-right sm:col-span-2 bg-stone-950/60 p-4 rounded-2xl border border-gold-500/20"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <div
                    class="w-8 h-8 rounded-xl bg-gold-500/10 border border-gold-500/20 text-gold-400 flex items-center justify-center shrink-0"
                  >
                    <Truck class="w-4 h-4" />
                  </div>
                  <div>
                    <span
                      class="text-xs font-black text-stone-100 flex items-center gap-1"
                    >
                      ارسال رایگان خودکار به ازای وزن خرید
                      <Sparkles class="w-3 h-3 text-gold-500" />
                    </span>
                    <span class="text-[10px] text-stone-400 block mt-0.5">
                      در صورت فعال‌سازی، سفارش‌هایی که مجموع وزنشان به این حد
                      برسد رایگان ارسال می‌شوند.
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  :class="[
                    'px-3 py-1.5 rounded-xl text-xs font-black border transition-all cursor-pointer shrink-0',
                    isFreeShippingEnabled
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : 'bg-stone-900 text-stone-400 border-stone-800 hover:text-stone-200',
                  ]"
                  @click="isFreeShippingEnabled = !isFreeShippingEnabled"
                >
                  {{ isFreeShippingEnabled ? 'فعال ✓' : 'غیرفعال' }}
                </button>
              </div>

              <div
                v-if="isFreeShippingEnabled"
                class="pt-2 border-t border-stone-850 space-y-3"
              >
                <div class="flex flex-wrap items-center gap-2">
                  <button
                    v-for="preset in freeShippingWeightPresets"
                    :key="preset.kg"
                    type="button"
                    :class="[
                      'text-xs px-3 py-1.5 rounded-xl border transition-all cursor-pointer font-bold',
                      freeShippingMinKg === preset.kg
                        ? 'bg-gold-500 text-stone-950 border-gold-500 shadow-sm font-black'
                        : 'bg-stone-900 text-stone-300 border-stone-800 hover:border-stone-700',
                    ]"
                    @click="freeShippingMinKg = preset.kg"
                  >
                    {{ preset.label }}
                  </button>

                  <div
                    class="flex items-center gap-1.5 bg-stone-900 border border-stone-800 px-2.5 py-1 rounded-xl mr-auto"
                  >
                    <span class="text-[11px] text-stone-400">حداقل وزن:</span>
                    <input
                      type="text"
                      inputmode="decimal"
                      :value="toPersianDigits(freeShippingMinKg)"
                      class="w-16 text-center bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-lg py-1 text-xs text-gold-400 outline-none font-black font-sans"
                      @input="freeShippingMinKg = parseDecimalInput($event)"
                    />
                    <span class="text-[11px] text-stone-300 font-bold">
                      کیلوگرم
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- انتخابگر تاریخ آخرین رست -->
            <div
              class="space-y-3.5 text-right sm:col-span-2 bg-stone-950/40 p-4 rounded-2xl border border-stone-850"
            >
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <Flame class="w-4 h-4 text-gold-500" :stroke-width="1.5" />
                  <label class="text-xs font-bold text-stone-200">
                    تاریخ آخرین برشته‌کاری (رست قهوه)
                  </label>
                </div>

                <button
                  v-if="roastDaysAgo !== ''"
                  type="button"
                  class="text-[11px] text-stone-400 hover:text-red-400 transition-colors font-medium cursor-pointer"
                  @click="roastDaysAgo = ''"
                >
                  غیرفعال‌سازی برچسب رست
                </button>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <button
                  v-for="item in roastPresets"
                  :key="item.days"
                  type="button"
                  :class="[
                    'text-xs px-3 py-2 rounded-xl border transition-all cursor-pointer font-bold',
                    roastDaysAgo === item.days
                      ? 'bg-gold-500 text-stone-950 border-gold-500 shadow-sm'
                      : 'bg-stone-900/90 text-stone-300 border-stone-800 hover:border-stone-700',
                  ]"
                  @click="roastDaysAgo = item.days"
                >
                  {{ item.label }}
                </button>

                <div
                  class="flex items-center gap-1.5 bg-stone-900/90 border border-stone-800 px-2.5 py-1.5 rounded-xl"
                >
                  <input
                    type="text"
                    inputmode="numeric"
                    :value="
                      roastDaysAgo === ''
                        ? ''
                        : toPersianDigits(roastDaysAgo.toString())
                    "
                    placeholder="دستی"
                    class="w-14 text-center bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-lg py-1 text-xs text-gold-400 outline-none font-bold font-sans"
                    @input="handleRoastDaysInput"
                  />
                  <span class="text-[11px] text-stone-400 font-bold">
                    روز پیش
                  </span>
                </div>
              </div>

              <div
                v-if="
                  roastDaysAgo !== '' && currentJalaliDisplay && roastStatus
                "
                class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-stone-900/40 border border-stone-800 text-xs"
              >
                <div class="flex items-center gap-1.5 text-stone-300">
                  <span class="text-stone-400">تاریخ درج‌شده برای خریدار:</span>
                  <b class="text-gold-400 font-sans">
                    {{ toPersianDigits(currentJalaliDisplay) }}
                  </b>
                </div>

                <div>
                  <span
                    v-if="roastStatus.isValid"
                    class="text-emerald-400 font-bold flex items-center gap-1 text-[11px]"
                  >
                    <Check class="w-3.5 h-3.5" />
                    {{ roastStatus.label }}
                  </span>
                  <span
                    v-else
                    class="text-amber-400 font-bold flex items-center gap-1 text-[11px]"
                  >
                    <AlertCircle class="w-3.5 h-3.5" />
                    {{ roastStatus.label }}
                  </span>
                </div>
              </div>

              <div
                v-else
                class="p-2.5 rounded-xl bg-stone-900/20 border border-dashed border-stone-850 text-center text-[11px] text-stone-500"
              >
                تاریخ رستی ثبت نشده است (در صفحه اصلی بدون برچسب نمایش می‌یابد).
              </div>
            </div>
          </div>

          <div class="pt-2">
            <button
              type="submit"
              :disabled="isSubmitting"
              class="w-full bg-gold-500 hover:bg-gold-600 text-stone-950 font-black py-3.5 px-6 rounded-2xl transition-colors cursor-pointer text-xs flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin" />
              <span>
                {{
                  isSubmitting
                    ? 'در حال ذخیره‌سازی...'
                    : 'به‌روزرسانی نرخ‌ها، موجودی انبار و کرایه پیک'
                }}
              </span>
            </button>
          </div>
        </form>
      </div>

      <div class="bg-stone-950/40 p-4 border border-stone-850 rounded-2xl">
        <p class="text-[11px] text-stone-400 leading-relaxed">
          🔒 تغییر این فیلدها بلافاصله مشخصات کالا را در پایگاه داده به‌روزرسانی
          کرده و مشتریان در صفحه اصلی جدیدترین نرخ‌ها را مشاهده خواهند کرد.
        </p>
      </div>
    </SectionErrorBoundary>

    <div
      v-else
      class="bg-stone-900/20 border border-dashed border-stone-850 rounded-2xl p-10 text-center space-y-2"
    >
      <p class="text-xs font-bold text-stone-400">
        محصول فعالی برای تنظیم قیمت و موجودی یافت نشد.
      </p>
    </div>
  </div>
</template>
