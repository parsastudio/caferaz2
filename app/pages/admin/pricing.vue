<script setup lang="ts">
import {
  Loader2,
  Coffee,
  Flame,
  Check,
  AlertCircle,
  RotateCcw,
} from 'lucide-vue-next';
import {
  extractErrorMessage,
  formatPersianNumber,
  toEnglishDigits,
  toPersianDigits,
} from '~/core/normalizers';
import {
  calculateDaysAgoFromGregorian,
  calculateGregorianDateFromDaysAgo,
  formatGregorianToJalaliString,
} from '~/core/jalali';
import {
  DEFAULT_PRODUCT_PRICING,
  DEFAULT_STOCK_GRAMS,
  type ProductDto,
} from '~/domain/product.schema';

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

const initialDaysAgo = calculateDaysAgoFromGregorian(
  data.value?.product?.lastRoastDate,
);

const arabicaRaw = ref<number>(
  data.value?.product?.pricing?.pricePerKgArabica ||
    DEFAULT_PRODUCT_PRICING.pricePerKgArabica,
);
const robustaRaw = ref<number>(
  data.value?.product?.pricing?.pricePerKgRobusta ||
    DEFAULT_PRODUCT_PRICING.pricePerKgRobusta,
);
const stockKg = ref<number>(
  (data.value?.product?.stockGrams || DEFAULT_STOCK_GRAMS) / 1000,
);
const deliveryFee = ref<number>(data.value?.product?.tehranDeliveryFee ?? 70000);
const roastDaysAgo = ref<number | ''>(
  initialDaysAgo !== null && initialDaysAgo >= 0 ? initialDaysAgo : '',
);
const isSubmitting = ref(false);

const roastPresets = [
  { label: 'امروز', days: 0 },
  { label: '۳ روز پیش', days: 3 },
  { label: '۱ هفته پیش', days: 7 },
  { label: '۲ هفته پیش', days: 14 },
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

const roastStatus = computed(() => {
  if (roastDaysAgo.value === '') return null;
  const d = Number(roastDaysAgo.value);
  if (d === 0) return { label: 'رست داغ امروز', isValid: true };
  if (d <= 3) return { label: 'فوق‌العاده تازه (کمتر از ۳ روز)', isValid: true };
  if (d <= 7) return { label: 'رست تازه هفته جاری', isValid: true };
  if (d <= 21) return { label: 'رست تازه کارگاه', isValid: true };
  return {
    label: 'بیش از ۲۱ روز (به خریدار نشان داده نمی‌شود)',
    isValid: false,
  };
});

function parseNumberInput(event: Event): number {
  const target = event.target as HTMLInputElement;
  const clean = toEnglishDigits(target.value).replace(/[^0-9]/g, '');
  return clean === '' ? 0 : parseInt(clean, 10);
}

function handleRoastDaysInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const clean = toEnglishDigits(target.value).replace(/[^0-9]/g, '');
  roastDaysAgo.value = clean === '' ? '' : parseInt(clean, 10);
}

async function handleSubmit() {
  if (!data.value?.product || isSubmitting.value) return;

  if (
    arabicaRaw.value <= 0 ||
    robustaRaw.value <= 0 ||
    stockKg.value < 0 ||
    deliveryFee.value < 0
  ) {
    toast.error('لطفاً مقادیر قیمت، موجودی و کرایه معتبر وارد کنید.');
    return;
  }

  isSubmitting.value = true;
  try {
    const res = await $fetch<{ success: boolean; message: string }>(
      '/api/admin/pricing',
      {
        method: 'PUT',
        body: {
          productId: data.value.product.id,
          pricePerKgArabica: arabicaRaw.value,
          pricePerKgRobusta: robustaRaw.value,
          stockGrams: Math.round(stockKg.value * 1000),
          tehranDeliveryFee: deliveryFee.value,
          lastRoastDate: currentGregorianDate.value,
        },
      },
    );

    if (mainProduct.value && mainProduct.value.id === data.value.product.id) {
      mainProduct.value = {
        ...mainProduct.value,
        stockGrams: Math.round(stockKg.value * 1000),
        tehranDeliveryFee: deliveryFee.value,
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

    <NuxtErrorBoundary v-else-if="data?.product">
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

            <div class="space-y-2 text-right">
              <label class="text-xs font-bold text-stone-300 block">
                موجودی فیزیکی کل انبار (کیلوگرم):
              </label>
              <input
                type="text"
                inputmode="numeric"
                :value="formatPersianNumber(stockKg)"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-2xl px-4 py-3 text-base text-gold-400 outline-none transition-all font-black text-center font-sans"
                @input="stockKg = parseNumberInput($event)"
              />
            </div>

            <div class="space-y-2 text-right">
              <label class="text-xs font-bold text-stone-300 block">
                کرایه پیک سایر مناطق تهران (تومان):
              </label>
              <input
                type="text"
                inputmode="numeric"
                :value="formatPersianNumber(deliveryFee)"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-2xl px-4 py-3 text-base text-gold-400 outline-none transition-all font-black text-center font-sans"
                @input="deliveryFee = parseNumberInput($event)"
              />
              <span class="text-[10px] text-stone-500 block">
                💡 پیروزی و حکیمیه رایگان بوده و این کرایه ثابت برای سایر مناطق
                تهران اعمال می‌شود.
              </span>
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

      <template #error="{ clearError }">
        <div
          class="bg-stone-900/30 border border-stone-850 rounded-2xl p-6 text-center space-y-3"
        >
          <p class="text-xs font-bold text-stone-300">
            خطایی در نمایش فرم قیمت‌گذاری رخ داد.
          </p>
          <BaseButton size="sm" variant="outline" @click="clearError()">
            <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
            تلاش مجدد
          </BaseButton>
        </div>
      </template>
    </NuxtErrorBoundary>
  </div>
</template>
