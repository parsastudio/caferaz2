<script setup lang="ts">
import {
  Coffee,
  Flame,
  Scale,
  Percent,
  Layers,
  Plus,
  Trash2,
  Check,
  Loader2,
  AlertCircle,
  RotateCcw,
  Power,
  Zap,
} from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

const toast = useToast();
const { mainProduct } = useSiteData();
const { uploadingKey, uploadErrors, uploadImage } = useAdminUpload();

const { data, status, error, refresh } = await useFetch<{
  product: ProductDto;
  config: EspressoConfigDto;
  shipping: ShippingConfig;
}>('/api/admin/espresso', {
  key: 'admin-espresso-data',
});

const activeTab = ref<'pricing' | 'weights' | 'blends' | 'grinds'>('pricing');
const isSubmitting = ref(false);

const arabicaPrice = ref<number>(DEFAULT_PRODUCT_PRICING.pricePerKgArabica);
const robustaPrice = ref<number>(DEFAULT_PRODUCT_PRICING.pricePerKgRobusta);
const stockArabicaKg = ref<number>(DEFAULT_STOCK_ARABICA_GRAMS / 1000);
const stockRobustaKg = ref<number>(DEFAULT_STOCK_ROBUSTA_GRAMS / 1000);
const expectedStockArabicaGrams = ref<number | undefined>(undefined);
const expectedStockRobustaGrams = ref<number | undefined>(undefined);
const allowCustomWeight = ref(true);
const minCustomWeightGrams = ref<number>(DEFAULT_MIN_CUSTOM_WEIGHT_GRAMS);
const maxCustomWeightGrams = ref<number>(DEFAULT_MAX_CUSTOM_WEIGHT_GRAMS);
const roastDaysAgo = ref<number | ''>('');

watch(
  () => data.value?.product,
  (product) => {
    if (!product) return;
    arabicaPrice.value =
      product.pricing?.pricePerKgArabica ??
      DEFAULT_PRODUCT_PRICING.pricePerKgArabica;
    robustaPrice.value =
      product.pricing?.pricePerKgRobusta ??
      DEFAULT_PRODUCT_PRICING.pricePerKgRobusta;
    stockArabicaKg.value = Number((product.stockArabicaGrams / 1000).toFixed(3));
    stockRobustaKg.value = Number((product.stockRobustaGrams / 1000).toFixed(3));
    expectedStockArabicaGrams.value = product.stockArabicaGrams;
    expectedStockRobustaGrams.value = product.stockRobustaGrams;
    allowCustomWeight.value = product.allowCustomWeight;
    minCustomWeightGrams.value = product.minCustomWeightGrams;
    maxCustomWeightGrams.value = product.maxCustomWeightGrams;
    const days = calculateDaysAgoFromGregorian(product.lastRoastDate);
    roastDaysAgo.value = days !== null && days >= 0 && days <= 3650 ? days : '';
  },
  { immediate: true },
);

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

async function handleSaveMainSettings() {
  if (!data.value?.product || isSubmitting.value) return;
  const nextArabica = Math.round(stockArabicaKg.value * 1000);
  const nextRobusta = Math.round(stockRobustaKg.value * 1000);

  const parsed = UpdateProductDetailsInputSchema.safeParse({
    productId: data.value.product.id,
    pricePerKgArabica: arabicaPrice.value,
    pricePerKgRobusta: robustaPrice.value,
    stockArabicaGrams: nextArabica,
    stockRobustaGrams: nextRobusta,
    expectedStockArabicaGrams: expectedStockArabicaGrams.value,
    expectedStockRobustaGrams: expectedStockRobustaGrams.value,
    allowCustomWeight: allowCustomWeight.value,
    minCustomWeightGrams: minCustomWeightGrams.value,
    maxCustomWeightGrams: maxCustomWeightGrams.value,
    lastRoastDate: currentGregorianDate.value,
  });

  if (!parsed.success) {
    toast.error(parsed.error.issues[0]?.message || 'اطلاعات نامعتبر است.');
    return;
  }

  isSubmitting.value = true;
  try {
    const res = await $fetch<{ success: boolean; message: string }>(
      '/api/admin/espresso',
      {
        method: 'PUT',
        body: parsed.data,
      },
    );

    expectedStockArabicaGrams.value = nextArabica;
    expectedStockRobustaGrams.value = nextRobusta;
    data.value.config.allowCustomWeight = allowCustomWeight.value;
    data.value.config.minCustomWeightGrams = minCustomWeightGrams.value;
    data.value.config.maxCustomWeightGrams = maxCustomWeightGrams.value;

    if (mainProduct.value && mainProduct.value.id === data.value.product.id) {
      mainProduct.value = {
        ...mainProduct.value,
        stockArabicaGrams: nextArabica,
        stockRobustaGrams: nextRobusta,
        allowCustomWeight: allowCustomWeight.value,
        minCustomWeightGrams: minCustomWeightGrams.value,
        maxCustomWeightGrams: maxCustomWeightGrams.value,
        lastRoastDate: currentGregorianDate.value,
        pricing: {
          pricePerKgArabica: arabicaPrice.value,
          pricePerKgRobusta: robustaPrice.value,
        },
      };
    }

    toast.success(res.message || 'تنظیمات اسپرسو ذخیره شد.');
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در ذخیره تنظیمات اسپرسو.'));
  } finally {
    isSubmitting.value = false;
  }
}

// مدیریت وزن‌ها
const newWeightGrams = ref<number>(1000);
const newWeightLabel = ref('');
const newWeightOrder = ref<number>(0);

async function handleAddWeight() {
  if (!data.value?.product || isSubmitting.value) return;
  const parsed = CreateEspressoWeightOptionInputSchema.safeParse({
    productId: data.value.product.id,
    weightGrams: Number(newWeightGrams.value),
    label: newWeightLabel.value,
    isActive: true,
    sortOrder: Number(newWeightOrder.value) || 0,
  });
  if (!parsed.success) {
    toast.error(parsed.error.issues[0]?.message || 'اطلاعات وزن نامعتبر است.');
    return;
  }

  isSubmitting.value = true;
  try {
    const res = await $fetch<{
      success: boolean;
      message: string;
      option: EspressoWeightOptionDto;
    }>('/api/admin/espresso/weights', {
      method: 'POST',
      body: parsed.data,
    });
    data.value.config.weights = [...data.value.config.weights, res.option].sort(
      (a, b) => a.sortOrder - b.sortOrder || a.weightGrams - b.weightGrams,
    );
    newWeightLabel.value = '';
    toast.success(res.message);
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در افزودن وزن.'));
  } finally {
    isSubmitting.value = false;
  }
}

async function handleToggleWeight(item: EspressoWeightOptionDto) {
  if (!data.value || isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    const res = await $fetch<{
      success: boolean;
      option: EspressoWeightOptionDto;
    }>(`/api/admin/espresso/weights/${item.id}`, {
      method: 'PATCH',
      body: { isActive: !item.isActive },
    });
    data.value.config.weights = data.value.config.weights.map((w) =>
      w.id === item.id ? res.option : w,
    );
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در تغییر وضعیت وزن.'));
  } finally {
    isSubmitting.value = false;
  }
}

// مدیریت بلندها
const blendTitle = ref('');
const blendDesc = ref('');
const blendImageUrl = ref<string | null>(null);
const blendArabicaPct = ref<number>(50);
const blendCaffeine = ref<number>(60);
const blendBody = ref<number>(60);
const blendAroma = ref<number>(65);
const blendTasteNote = ref('');
const blendOrder = ref<number>(0);

const blendRobustaPct = computed(() => 100 - blendArabicaPct.value);

async function handleSelectNewBlendImage(file: File) {
  const url = await uploadImage('blend_new', file, 'blend_image');
  if (url) {
    blendImageUrl.value = url;
  }
}

async function handleUpdateBlendImage(
  item: EspressoBlendOptionDto,
  file: File,
) {
  const url = await uploadImage(`blend_${item.id}`, file, 'blend_image');
  if (!url || !data.value) return;
  try {
    const res = await $fetch<{
      success: boolean;
      option: EspressoBlendOptionDto;
    }>(`/api/admin/espresso/blends/${item.id}`, {
      method: 'PATCH',
      body: { imageUrl: url },
    });
    data.value.config.blends = data.value.config.blends.map((b) =>
      b.id === item.id ? res.option : b,
    );
    toast.success('تصویر ترکیب ذخیره شد.');
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در ذخیره تصویر ترکیب.'));
  }
}

async function handleRemoveBlendImage(item: EspressoBlendOptionDto) {
  if (!data.value) return;
  try {
    const res = await $fetch<{
      success: boolean;
      option: EspressoBlendOptionDto;
    }>(`/api/admin/espresso/blends/${item.id}`, {
      method: 'PATCH',
      body: { imageUrl: null },
    });
    data.value.config.blends = data.value.config.blends.map((b) =>
      b.id === item.id ? res.option : b,
    );
    toast.success('تصویر ترکیب حذف شد.');
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در حذف تصویر ترکیب.'));
  }
}

async function handleAddBlend() {
  if (!data.value?.product || isSubmitting.value) return;
  const parsed = CreateEspressoBlendOptionInputSchema.safeParse({
    productId: data.value.product.id,
    title: blendTitle.value,
    description: blendDesc.value,
    imageUrl: blendImageUrl.value,
    arabicaPct: Number(blendArabicaPct.value),
    robustaPct: 100 - Number(blendArabicaPct.value),
    caffeine: Number(blendCaffeine.value),
    body: Number(blendBody.value),
    aroma: Number(blendAroma.value),
    tasteNote: blendTasteNote.value,
    isActive: true,
    sortOrder: Number(blendOrder.value) || 0,
  });

  if (!parsed.success) {
    toast.error(parsed.error.issues[0]?.message || 'اطلاعات ترکیب نامعتبر است.');
    return;
  }

  isSubmitting.value = true;
  try {
    const res = await $fetch<{
      success: boolean;
      message: string;
      option: EspressoBlendOptionDto;
    }>('/api/admin/espresso/blends', {
      method: 'POST',
      body: parsed.data,
    });
    data.value.config.blends = [...data.value.config.blends, res.option].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
    blendTitle.value = '';
    blendDesc.value = '';
    blendImageUrl.value = null;
    blendTasteNote.value = '';
    toast.success(res.message);
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در افزودن ترکیب.'));
  } finally {
    isSubmitting.value = false;
  }
}

async function handleToggleBlend(item: EspressoBlendOptionDto) {
  if (!data.value || isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    const res = await $fetch<{
      success: boolean;
      option: EspressoBlendOptionDto;
    }>(`/api/admin/espresso/blends/${item.id}`, {
      method: 'PATCH',
      body: { isActive: !item.isActive },
    });
    data.value.config.blends = data.value.config.blends.map((b) =>
      b.id === item.id ? res.option : b,
    );
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در تغییر وضعیت ترکیب.'));
  } finally {
    isSubmitting.value = false;
  }
}

// مدیریت آسیاب‌ها
const grindTitle = ref('');
const grindDesc = ref('');
const grindOrder = ref<number>(0);

async function handleAddGrind() {
  if (!data.value?.product || isSubmitting.value) return;
  const parsed = CreateEspressoGrindOptionInputSchema.safeParse({
    productId: data.value.product.id,
    title: grindTitle.value,
    description: grindDesc.value,
    isActive: true,
    sortOrder: Number(grindOrder.value) || 0,
  });

  if (!parsed.success) {
    toast.error(parsed.error.issues[0]?.message || 'اطلاعات آسیاب نامعتبر است.');
    return;
  }

  isSubmitting.value = true;
  try {
    const res = await $fetch<{
      success: boolean;
      message: string;
      option: EspressoGrindOptionDto;
    }>('/api/admin/espresso/grinds', {
      method: 'POST',
      body: parsed.data,
    });
    data.value.config.grinds = [...data.value.config.grinds, res.option].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
    grindTitle.value = '';
    grindDesc.value = '';
    toast.success(res.message);
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در افزودن آسیاب.'));
  } finally {
    isSubmitting.value = false;
  }
}

async function handleToggleGrind(item: EspressoGrindOptionDto) {
  if (!data.value || isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    const res = await $fetch<{
      success: boolean;
      option: EspressoGrindOptionDto;
    }>(`/api/admin/espresso/grinds/${item.id}`, {
      method: 'PATCH',
      body: { isActive: !item.isActive },
    });
    data.value.config.grinds = data.value.config.grinds.map((g) =>
      g.id === item.id ? res.option : g,
    );
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در تغییر وضعیت آسیاب.'));
  } finally {
    isSubmitting.value = false;
  }
}

// حذف نرم مشترک
const confirmDeleteTarget = ref<{
  type: 'weights' | 'blends' | 'grinds';
  id: string;
  label: string;
} | null>(null);

async function executeConfirmedDelete() {
  const target = confirmDeleteTarget.value;
  if (!target || !data.value || isSubmitting.value) return;

  isSubmitting.value = true;
  try {
    const res = await $fetch<{ success: boolean; message: string }>(
      `/api/admin/espresso/${target.type}/${target.id}`,
      { method: 'DELETE' },
    );

    if (target.type === 'weights') {
      data.value.config.weights = data.value.config.weights.filter(
        (w) => w.id !== target.id,
      );
    } else if (target.type === 'blends') {
      data.value.config.blends = data.value.config.blends.filter(
        (b) => b.id !== target.id,
      );
    } else {
      data.value.config.grinds = data.value.config.grinds.filter(
        (g) => g.id !== target.id,
      );
    }

    toast.success(res.message);
    confirmDeleteTarget.value = null;
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در حذف گزینه.'));
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="space-y-8 text-right max-w-5xl" dir="rtl">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-black text-stone-100">
          تنظیمات تخصصی اسپرسو فله
        </h1>
        <p class="text-xs text-stone-400 mt-1">
          مدیریت نرخ عربیکا/روبوستا، موجودی تفکیک‌شده، وزن‌های قابل انتخاب، طراح بلندها و درجات آسیاب
        </p>
      </div>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1" />
        تازه‌سازی
      </BaseButton>
    </div>

    <div v-if="status === 'pending' && !data" class="space-y-4">
      <BaseSkeleton class="h-12 w-full max-w-2xl rounded-2xl" />
      <BaseSkeleton class="h-80 w-full rounded-3xl" />
    </div>

    <div
      v-else-if="error && !data"
      class="bg-stone-900/40 border border-stone-800 rounded-2xl p-8 text-center space-y-4"
    >
      <AlertCircle class="w-8 h-8 text-red-400 mx-auto" />
      <p class="text-xs font-bold text-stone-300">خطا در دریافت تنظیمات اسپرسو.</p>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
        تلاش مجدد
      </BaseButton>
    </div>

    <SectionErrorBoundary
      v-else-if="data"
      fallback-message="خطایی در نمایش تنظیمات اسپرسو رخ داد."
    >
      <div class="space-y-6">
        <div
          class="flex items-center gap-2 bg-stone-900/40 p-1.5 rounded-2xl border border-stone-850 overflow-x-auto whitespace-nowrap"
        >
          <button
            type="button"
            :class="[
              'px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all',
              activeTab === 'pricing'
                ? 'bg-gold-500 text-stone-950 font-black'
                : 'text-stone-400 hover:text-stone-200',
            ]"
            @click="activeTab = 'pricing'"
          >
            <Coffee class="w-3.5 h-3.5" />
            قیمت، موجودی و رست
          </button>
          <button
            type="button"
            :class="[
              'px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all',
              activeTab === 'weights'
                ? 'bg-gold-500 text-stone-950 font-black'
                : 'text-stone-400 hover:text-stone-200',
            ]"
            @click="activeTab = 'weights'"
          >
            <Scale class="w-3.5 h-3.5" />
            وزن‌ها ({{ toPersianDigits(data.config.weights.length) }})
          </button>
          <button
            type="button"
            :class="[
              'px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all',
              activeTab === 'blends'
                ? 'bg-gold-500 text-stone-950 font-black'
                : 'text-stone-400 hover:text-stone-200',
            ]"
            @click="activeTab = 'blends'"
          >
            <Percent class="w-3.5 h-3.5" />
            طراح بلندها ({{ toPersianDigits(data.config.blends.length) }})
          </button>
          <button
            type="button"
            :class="[
              'px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all',
              activeTab === 'grinds'
                ? 'bg-gold-500 text-stone-950 font-black'
                : 'text-stone-400 hover:text-stone-200',
            ]"
            @click="activeTab = 'grinds'"
          >
            <Layers class="w-3.5 h-3.5" />
            آسیاب‌ها ({{ toPersianDigits(data.config.grinds.length) }})
          </button>
        </div>

        <!-- تب ۱: نرخ، موجودی دوگانه و رست -->
        <form
          v-if="activeTab === 'pricing'"
          class="bg-stone-900/35 border border-stone-800 rounded-3xl p-6 space-y-6"
          @submit.prevent="handleSaveMainSettings"
        >
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-2">
              <label class="text-xs font-bold text-stone-300 block">
                قیمت هر کیلوگرم عربیکا (تومان):
              </label>
              <input
                type="text"
                inputmode="numeric"
                :value="formatPersianNumber(arabicaPrice)"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-2xl px-4 py-3 text-base text-gold-400 font-black text-center font-sans outline-none"
                @input="arabicaPrice = parseNumberInput($event)"
              />
            </div>

            <div class="space-y-2">
              <label class="text-xs font-bold text-stone-300 block">
                قیمت هر کیلوگرم روبوستا (تومان):
              </label>
              <input
                type="text"
                inputmode="numeric"
                :value="formatPersianNumber(robustaPrice)"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-2xl px-4 py-3 text-base text-gold-400 font-black text-center font-sans outline-none"
                @input="robustaPrice = parseNumberInput($event)"
              />
            </div>

            <div class="space-y-2">
              <label class="text-xs font-bold text-stone-300 block">
                موجودی انبار عربیکا (کیلوگرم):
              </label>
              <input
                type="text"
                inputmode="decimal"
                :value="toPersianDigits(stockArabicaKg)"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-2xl px-4 py-3 text-base text-emerald-400 font-black text-center font-sans outline-none"
                @input="stockArabicaKg = parseDecimalInput($event)"
              />
            </div>

            <div class="space-y-2">
              <label class="text-xs font-bold text-stone-300 block">
                موجودی انبار روبوستا (کیلوگرم):
              </label>
              <input
                type="text"
                inputmode="decimal"
                :value="toPersianDigits(stockRobustaKg)"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-2xl px-4 py-3 text-base text-emerald-400 font-black text-center font-sans outline-none"
                @input="stockRobustaKg = parseDecimalInput($event)"
              />
            </div>
          </div>

          <div class="bg-stone-950/50 border border-stone-850 rounded-2xl p-4 space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-stone-200 flex items-center gap-1.5">
                <Flame class="w-4 h-4 text-gold-500" />
                تاریخ آخرین برشته‌کاری (رست)
              </span>
              <button
                v-if="roastDaysAgo !== ''"
                type="button"
                class="text-[11px] text-stone-400 hover:text-red-400 cursor-pointer"
                @click="roastDaysAgo = ''"
              >
                حذف برچسب رست
              </button>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button
                v-for="item in roastPresets"
                :key="item.days"
                type="button"
                :class="[
                  'text-xs px-3 py-1.5 rounded-xl border font-bold cursor-pointer transition-all',
                  roastDaysAgo === item.days
                    ? 'bg-gold-500 text-stone-950 border-gold-500'
                    : 'bg-stone-900 text-stone-300 border-stone-800',
                ]"
                @click="roastDaysAgo = item.days"
              >
                {{ item.label }}
              </button>
              <div class="flex items-center gap-1.5 bg-stone-900 border border-stone-800 px-2.5 py-1 rounded-xl">
                <input
                  v-model.number="roastDaysAgo"
                  type="number"
                  min="0"
                  max="3650"
                  dir="ltr"
                  placeholder="دستی"
                  class="w-14 text-center bg-stone-950 border border-stone-800 rounded-lg py-1 text-xs text-gold-400 font-sans outline-none"
                />
                <span class="text-[11px] text-stone-400">روز پیش</span>
              </div>
            </div>
            <div v-if="currentJalaliDisplay && roastStatus" class="text-xs flex flex-wrap justify-between gap-2 pt-1">
              <span class="text-stone-300">
                تاریخ نمایشی: <b class="text-gold-400 font-sans">{{ toPersianDigits(currentJalaliDisplay) }}</b>
              </span>
              <span :class="roastStatus.isValid ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'">
                {{ roastStatus.label }}
              </span>
            </div>
          </div>

          <BaseButton type="submit" :disabled="isSubmitting" class="w-full py-6 text-xs font-black rounded-2xl">
            <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin ml-1.5" />
            <Check v-else class="w-4 h-4 ml-1.5" />
            ذخیره قیمت، موجودی دوگانه و تاریخ رست
          </BaseButton>
        </form>

        <!-- تب ۲: مدیریت وزن‌ها -->
        <div v-else-if="activeTab === 'weights'" class="space-y-6">
          <div class="bg-stone-900/35 border border-stone-800 rounded-3xl p-5 space-y-4">
            <div class="flex items-center justify-between gap-3">
              <div>
                <h2 class="text-sm font-black text-stone-100">ورود وزن دلخواه توسط مشتری</h2>
                <p class="text-[11px] text-stone-400 mt-0.5">
                  اگر خاموش شود، مشتری فقط می‌تواند از لیست وزن‌های تعریف‌شده زیر انتخاب کند.
                </p>
              </div>
              <button
                type="button"
                :class="[
                  'px-3.5 py-1.5 rounded-xl text-xs font-black border cursor-pointer',
                  allowCustomWeight
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-stone-950 text-stone-400 border-stone-800',
                ]"
                @click="allowCustomWeight = !allowCustomWeight"
              >
                {{ allowCustomWeight ? 'مجاز ✓' : 'غیرفعال' }}
              </button>
            </div>

            <div v-if="allowCustomWeight" class="grid grid-cols-2 gap-3 pt-2 border-t border-stone-850">
              <div class="space-y-1">
                <label class="text-[11px] text-stone-400 font-bold">حداقل وزن (گرم):</label>
                <input
                  v-model.number="minCustomWeightGrams"
                  type="number"
                  min="100"
                  dir="ltr"
                  class="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-xs text-stone-100 text-center font-sans"
                />
              </div>
              <div class="space-y-1">
                <label class="text-[11px] text-stone-400 font-bold">حداکثر وزن (گرم):</label>
                <input
                  v-model.number="maxCustomWeightGrams"
                  type="number"
                  min="100"
                  dir="ltr"
                  class="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-xs text-stone-100 text-center font-sans"
                />
              </div>
            </div>

            <div class="flex justify-end">
              <BaseButton size="sm" :disabled="isSubmitting" @click="handleSaveMainSettings">
                <Check class="w-3.5 h-3.5 ml-1" />
                ذخیره تنظیم وزن دلخواه
              </BaseButton>
            </div>
          </div>

          <form
            class="bg-gold-500/5 border border-gold-500/20 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            @submit.prevent="handleAddWeight"
          >
            <div class="sm:col-span-3 space-y-1">
              <label class="text-[11px] font-bold text-stone-300">وزن (گرم):</label>
              <input
                v-model.number="newWeightGrams"
                type="number"
                min="100"
                dir="ltr"
                class="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2.5 text-xs text-stone-100 text-center font-sans"
              />
            </div>
            <div class="sm:col-span-5 space-y-1">
              <label class="text-[11px] font-bold text-stone-300">عنوان نمایشی:</label>
              <input
                v-model="newWeightLabel"
                type="text"
                placeholder="مثال: ۲۵۰ گرمی"
                class="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2.5 text-xs text-stone-100"
              />
            </div>
            <div class="sm:col-span-2 space-y-1">
              <label class="text-[11px] font-bold text-stone-300">ترتیب:</label>
              <input
                v-model.number="newWeightOrder"
                type="number"
                min="0"
                dir="ltr"
                class="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2.5 text-xs text-stone-100 text-center font-sans"
              />
            </div>
            <div class="sm:col-span-2">
              <BaseButton type="submit" :disabled="isSubmitting" class="w-full h-10 text-xs font-black">
                <Plus class="w-4 h-4 ml-1" />
                افزودن
              </BaseButton>
            </div>
          </form>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div
              v-for="w in data.config.weights"
              :key="w.id"
              :class="[
                'bg-stone-900/35 border rounded-2xl p-4 flex items-center justify-between gap-2',
                w.isActive ? 'border-stone-800' : 'border-stone-850 opacity-55',
              ]"
            >
              <div>
                <span class="text-sm font-black text-stone-100 block">{{ w.label }}</span>
                <span class="text-[11px] text-gold-400 font-sans">
                  {{ formatPersianNumber(w.weightGrams) }} گرم
                </span>
              </div>
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  :class="[
                    'p-2 rounded-xl border cursor-pointer',
                    w.isActive
                      ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                      : 'text-stone-500 border-stone-800 bg-stone-950',
                  ]"
                  @click="handleToggleWeight(w)"
                >
                  <Power class="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  class="p-2 rounded-xl border border-stone-800 text-stone-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                  @click="confirmDeleteTarget = { type: 'weights', id: w.id, label: w.label }"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- تب ۳: طراح بلندها با پیش‌نمایش زنده -->
        <div v-else-if="activeTab === 'blends'" class="space-y-6">
          <form
            class="bg-gold-500/5 border border-gold-500/20 rounded-3xl p-5 sm:p-6 space-y-5"
            @submit.prevent="handleAddBlend"
          >
            <h2 class="text-sm font-bold text-ink flex items-center gap-2">
              <Percent class="w-4 h-4 text-brass" />
              طراحی ترکیب (بلند) جدید
            </h2>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="space-y-1">
                <label class="text-xs font-bold text-stone-300">نام ترکیب:</label>
                <input
                  v-model="blendTitle"
                  type="text"
                  placeholder="مثال: ۶۰٪ روبوستا / ۴۰٪ عربیکا"
                  class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-3.5 py-2.5 text-xs text-stone-100"
                />
              </div>
              <div class="space-y-1">
                <label class="text-xs font-bold text-stone-300">برچسب طعمی کوتاه:</label>
                <input
                  v-model="blendTasteNote"
                  type="text"
                  placeholder="مثال: کرمای غلیظ و تلخی دلچسب"
                  class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-3.5 py-2.5 text-xs text-stone-100"
                />
              </div>
            </div>

            <div class="space-y-1">
              <label class="text-xs font-bold text-stone-300">توضیح یک‌خطی برای مشتری:</label>
              <input
                v-model="blendDesc"
                type="text"
                placeholder="مثال: انتخاب محبوب دوستداران اسپرسو متعادل روزانه"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-3.5 py-2.5 text-xs text-stone-100"
              />
            </div>

            <div class="max-w-xs">
              <AdminImageUploader
                :image-url="blendImageUrl"
                aspect-class="aspect-[16/10]"
                recommendation="تصویر ترکیب (اختیاری - نسبت ۱۶:۱۰)"
                :is-uploading="uploadingKey === 'blend_new'"
                :error="uploadErrors.blend_new"
                @select-file="handleSelectNewBlendImage"
                @remove="blendImageUrl = null"
              />
            </div>

            <div class="bg-stone-950/70 border border-stone-800 rounded-2xl p-4 space-y-4">
              <div class="flex items-center justify-between text-xs font-black">
                <span class="text-stone-300">روبوستا: {{ toPersianDigits(blendRobustaPct) }}٪</span>
                <span class="text-gold-400">عربیکا: {{ toPersianDigits(blendArabicaPct) }}٪</span>
              </div>
              <input
                v-model.number="blendArabicaPct"
                type="range"
                min="0"
                max="100"
                step="5"
                class="w-full accent-gold-500 cursor-pointer"
              />
              <div class="h-4 w-full bg-stone-900 rounded-full overflow-hidden flex border border-stone-800">
                <div
                  v-if="blendRobustaPct > 0"
                  :style="{ width: `${blendRobustaPct}%` }"
                  class="h-full bg-stone-700 transition-all"
                />
                <div
                  v-if="blendArabicaPct > 0"
                  :style="{ width: `${blendArabicaPct}%` }"
                  class="h-full bg-gold-500 transition-all"
                />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div class="space-y-1">
                  <label class="text-[11px] text-stone-400 flex justify-between">
                    <span class="flex items-center gap-1"><Zap class="w-3 h-3 text-gold-500" /> کافئین</span>
                    <span class="font-sans text-gold-400">{{ toPersianDigits(blendCaffeine) }}٪</span>
                  </label>
                  <input v-model.number="blendCaffeine" type="range" min="0" max="100" class="w-full accent-gold-500" />
                </div>
                <div class="space-y-1">
                  <label class="text-[11px] text-stone-400 flex justify-between">
                    <span>غلظت (Body)</span>
                    <span class="font-sans text-stone-200">{{ toPersianDigits(blendBody) }}٪</span>
                  </label>
                  <input v-model.number="blendBody" type="range" min="0" max="100" class="w-full accent-stone-300" />
                </div>
                <div class="space-y-1">
                  <label class="text-[11px] text-stone-400 flex justify-between">
                    <span>عطر (Aroma)</span>
                    <span class="font-sans text-gold-300">{{ toPersianDigits(blendAroma) }}٪</span>
                  </label>
                  <input v-model.number="blendAroma" type="range" min="0" max="100" class="w-full accent-gold-400" />
                </div>
              </div>
            </div>

            <div class="flex justify-end">
              <BaseButton type="submit" :disabled="isSubmitting" class="px-6 text-xs font-black">
                <Plus class="w-4 h-4 ml-1" />
                افزودن ترکیب به سایت
              </BaseButton>
            </div>
          </form>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              v-for="b in data.config.blends"
              :key="b.id"
              :class="[
                'bg-stone-900/35 border rounded-2xl p-4 space-y-3',
                b.isActive ? 'border-stone-800' : 'border-stone-850 opacity-55',
              ]"
            >
              <div class="flex items-start justify-between gap-2">
                <div>
                  <span class="text-sm font-black text-stone-100 block">{{ b.title }}</span>
                  <span class="text-[11px] text-stone-400 block mt-0.5">{{ b.description }}</span>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    :class="[
                      'p-2 rounded-xl border cursor-pointer',
                      b.isActive
                        ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                        : 'text-stone-500 border-stone-800 bg-stone-950',
                    ]"
                    @click="handleToggleBlend(b)"
                  >
                    <Power class="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    class="p-2 rounded-xl border border-stone-800 text-stone-400 hover:text-red-400 cursor-pointer"
                    @click="confirmDeleteTarget = { type: 'blends', id: b.id, label: b.title }"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div class="h-2.5 w-full bg-stone-950 rounded-full overflow-hidden flex">
                <div :style="{ width: `${b.robustaPct}%` }" class="h-full bg-stone-700" />
                <div :style="{ width: `${b.arabicaPct}%` }" class="h-full bg-gold-500" />
              </div>
              <AdminImageUploader
                :image-url="b.imageUrl"
                aspect-class="aspect-[16/10]"
                recommendation="تصویر نمایشی این ترکیب"
                :is-uploading="uploadingKey === `blend_${b.id}`"
                :error="uploadErrors[`blend_${b.id}`]"
                @select-file="(file) => handleUpdateBlendImage(b, file)"
                @remove="handleRemoveBlendImage(b)"
              />
              <div class="flex justify-between text-[10px] text-stone-400 font-sans">
                <span>روبوستا {{ toPersianDigits(b.robustaPct) }}٪ / عربیکا {{ toPersianDigits(b.arabicaPct) }}٪</span>
                <span class="text-gold-400 font-bold">{{ b.tasteNote }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- تب ۴: مدیریت آسیاب‌ها -->
        <div v-else class="space-y-6">
          <form
            class="bg-gold-500/5 border border-gold-500/20 rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            @submit.prevent="handleAddGrind"
          >
            <div class="sm:col-span-4 space-y-1">
              <label class="text-[11px] font-bold text-stone-300">عنوان نوع آسیاب:</label>
              <input
                v-model="grindTitle"
                type="text"
                placeholder="مثال: آسیاب وی‌سیکستی (V60)"
                class="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2.5 text-xs text-stone-100"
              />
            </div>
            <div class="sm:col-span-5 space-y-1">
              <label class="text-[11px] font-bold text-stone-300">توضیح کوتاه:</label>
              <input
                v-model="grindDesc"
                type="text"
                placeholder="مناسب دم‌آوری دمی دستی"
                class="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2.5 text-xs text-stone-100"
              />
            </div>
            <div class="sm:col-span-1 space-y-1">
              <label class="text-[11px] font-bold text-stone-300">ترتیب:</label>
              <input
                v-model.number="grindOrder"
                type="number"
                min="0"
                dir="ltr"
                class="w-full bg-stone-950 border border-stone-800 rounded-xl px-2 py-2.5 text-xs text-stone-100 text-center font-sans"
              />
            </div>
            <div class="sm:col-span-2">
              <BaseButton type="submit" :disabled="isSubmitting" class="w-full h-10 text-xs font-black">
                <Plus class="w-4 h-4 ml-1" />
                افزودن
              </BaseButton>
            </div>
          </form>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div
              v-for="g in data.config.grinds"
              :key="g.id"
              :class="[
                'bg-stone-900/35 border rounded-2xl p-4 flex items-center justify-between gap-2',
                g.isActive ? 'border-stone-800' : 'border-stone-850 opacity-55',
              ]"
            >
              <div>
                <span class="text-xs font-black text-stone-100 block">{{ g.title }}</span>
                <span class="text-[11px] text-stone-400 block mt-0.5">{{ g.description }}</span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  :class="[
                    'p-2 rounded-xl border cursor-pointer',
                    g.isActive
                      ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                      : 'text-stone-500 border-stone-800 bg-stone-950',
                  ]"
                  @click="handleToggleGrind(g)"
                >
                  <Power class="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  class="p-2 rounded-xl border border-stone-800 text-stone-400 hover:text-red-400 cursor-pointer"
                  @click="confirmDeleteTarget = { type: 'grinds', id: g.id, label: g.title }"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <BaseConfirmModal
          :open="Boolean(confirmDeleteTarget)"
          title="حذف گزینه"
          :description="`آیا از حذف «${confirmDeleteTarget?.label ?? ''}» اطمینان دارید؟ سفارش‌های قبلی بدون آسیب حفظ می‌شوند.`"
          :is-loading="isSubmitting"
          @update:open="(val) => !val && (confirmDeleteTarget = null)"
          @confirm="executeConfirmedDelete"
        />
      </div>
    </SectionErrorBoundary>
  </div>
</template>
