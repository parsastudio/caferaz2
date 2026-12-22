<script setup lang="ts">
import {
  Ticket,
  Plus,
  Zap,
  Key,
  Percent,
  Trash,
  ToggleLeft,
  ToggleRight,
  Calendar,
  Scale,
  DollarSign,
  Sparkles,
  AlertCircle,
  RotateCcw,
  ChevronDown,
  Loader2,
} from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

const toast = useToast();
const { activeCoupons: globalPublicCoupons } = useSiteData();

const { data, status, error, refresh } = await useFetch<{
  coupons: AdminCouponDto[];
  products: ProductSummaryOption[];
  sections?: StoreSectionDto[];
}>('/api/admin/coupons', {
  key: 'admin-coupons-list',
  default: () => ({ coupons: [], products: [], sections: [] }),
});

const coupons = computed({
  get: () => data.value.coupons,
  set: (next) => {
    data.value.coupons = next;
  },
});
const products = computed(() => data.value.products);
const sections = computed(() => data.value.sections ?? []);

const isCreateOpen = ref(false);
const isSubmitting = ref(false);
const activeActionCouponId = ref<string | null>(null);
const confirmDeleteCouponId = ref<string | null>(null);

const formCode = ref('');
const formType = ref<CouponType>('user_code');
const formScope = ref<CouponScope>('all');
const formSectionId = ref('');
const formMinOrderAmount = ref(0);
const formDiscountType = ref<DiscountType>('percentage');
const formDiscountValue = ref(10);
const formProductId = ref(products.value[0]?.id ?? '');

watch(
  products,
  (list) => {
    if (
      list.length > 0 &&
      (!formProductId.value || !list.some((p) => p.id === formProductId.value))
    ) {
      formProductId.value = list[0]!.id;
    }
  },
  { immediate: true },
);
const formMinWeightGrams = ref(0);
const formValidFrom = ref('');
const formValidTo = ref('');
const formMaxDiscountAmount = ref(0);
const formAllowStacking = ref(false);
const formError = ref<string | null>(null);
const couponSearch = ref('');
const couponStatusFilter = ref<'all' | 'active' | 'inactive' | 'expired'>('all');

watch(formDiscountType, (nextType) => {
  if (nextType === 'percentage' && formDiscountValue.value > 100) {
    formDiscountValue.value = 10;
  }
});

const filteredCoupons = computed(() => {
  const q = couponSearch.value.trim().toLowerCase();
  return coupons.value.filter((c) => {
    const expired = isCouponExpired(c);
    if (couponStatusFilter.value === 'active' && (!c.isActive || expired)) {
      return false;
    }
    if (couponStatusFilter.value === 'inactive' && c.isActive) return false;
    if (couponStatusFilter.value === 'expired' && !expired) return false;
    if (!q) return true;
    return c.code.toLowerCase().includes(q);
  });
});

function syncGlobalPublicCoupons() {
  globalPublicCoupons.value = coupons.value
    .map(toPublicCouponDto)
    .filter((c): c is PublicCouponDto => c !== null);
}

const totalCoupons = computed(() => coupons.value.length);
const activeCouponsCount = computed(
  () => coupons.value.filter((c) => c.isActive).length,
);
const directCouponsCount = computed(
  () => coupons.value.filter((c) => c.type === 'product_direct').length,
);
const codeCouponsCount = computed(
  () => coupons.value.filter((c) => c.type === 'user_code').length,
);

const tehranTodayStr = computed(() => getTehranTodayString());

function isCouponExpired(coupon: AdminCouponDto): boolean {
  if (!coupon.validTo) return false;
  return !isCouponDateWithinRange({ validTo: coupon.validTo }, tehranTodayStr.value);
}

function resetCreateForm() {
  formCode.value = '';
  formType.value = 'user_code';
  formScope.value = 'all';
  formSectionId.value = sections.value[0]?.id ?? '';
  formMinOrderAmount.value = 0;
  formDiscountType.value = 'percentage';
  formDiscountValue.value = 10;
  formMinWeightGrams.value = 0;
  formValidFrom.value = '';
  formValidTo.value = '';
  formMaxDiscountAmount.value = 0;
  formAllowStacking.value = false;
  formError.value = null;
}

async function handleToggleStatus(id: string) {
  if (isSubmitting.value) return;
  isSubmitting.value = true;
  activeActionCouponId.value = id;

  try {
    const res = await $fetch<{
      success: boolean;
      isActive: boolean;
      message: string;
    }>(`/api/admin/coupons/${id}/toggle`, {
      method: 'PATCH',
    });

    coupons.value = coupons.value.map((c) =>
      c.id === id ? { ...c, isActive: res.isActive } : c,
    );
    syncGlobalPublicCoupons();
    toast.success(res.message || 'وضعیت فعال‌بودن کوپن تغییر یافت.');
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در تغییر وضعیت کوپن.'));
  } finally {
    isSubmitting.value = false;
    activeActionCouponId.value = null;
  }
}

function promptDeleteCoupon(id: string) {
  if (isSubmitting.value) return;
  confirmDeleteCouponId.value = id;
}

async function executeDeleteCoupon() {
  const id = confirmDeleteCouponId.value;
  if (!id || isSubmitting.value) return;

  isSubmitting.value = true;
  activeActionCouponId.value = id;
  try {
    const res = await $fetch<{ success: boolean; message: string }>(
      `/api/admin/coupons/${id}`,
      {
        method: 'DELETE',
      },
    );

    coupons.value = coupons.value.filter((c) => c.id !== id);
    syncGlobalPublicCoupons();
    toast.success(res.message || 'کوپن با موفقیت حذف شد.');
    confirmDeleteCouponId.value = null;
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در حذف کوپن.'));
  } finally {
    isSubmitting.value = false;
    activeActionCouponId.value = null;
  }
}

async function handleCreateCoupon() {
  if (isSubmitting.value) return;
  formError.value = null;

  const parsed = CreateCouponInputSchema.safeParse({
    code: formCode.value.trim() || undefined,
    type: formType.value,
    scope: formScope.value,
    discountType: formDiscountType.value,
    discountValue: Number(formDiscountValue.value) || 0,
    productId:
      formScope.value === 'espresso' ? formProductId.value || undefined : undefined,
    sectionId:
      formScope.value === 'section' ? formSectionId.value || undefined : undefined,
    minWeightGrams:
      formType.value === 'conditional' && Number(formMinWeightGrams.value) > 0
        ? Number(formMinWeightGrams.value)
        : undefined,
    minOrderAmount:
      Number(formMinOrderAmount.value) > 0
        ? Number(formMinOrderAmount.value)
        : undefined,
    validFrom: formValidFrom.value.trim() || undefined,
    validTo: formValidTo.value.trim() || undefined,
    maxDiscountAmount:
      formDiscountType.value === 'percentage' &&
      Number(formMaxDiscountAmount.value) > 0
        ? Number(formMaxDiscountAmount.value)
        : undefined,
    isActive: true,
    allowStacking:
      formType.value === 'user_code' ? formAllowStacking.value : false,
  });

  if (!parsed.success) {
    formError.value =
      parsed.error.issues[0]?.message || 'اطلاعات کوپن نامعتبر است.';
    return;
  }

  isSubmitting.value = true;
  try {
    const res = await $fetch<{
      success: boolean;
      message: string;
      coupon: AdminCouponDto;
    }>('/api/admin/coupons', {
      method: 'POST',
      body: parsed.data,
    });

    coupons.value = [res.coupon, ...coupons.value];
    syncGlobalPublicCoupons();
    toast.success(res.message || 'کوپن جدید با موفقیت ثبت شد.');
    isCreateOpen.value = false;
    resetCreateForm();
  } catch (err) {
    formError.value = extractErrorMessage(err, 'خطا در ذخیره‌سازی کوپن جدید.');
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="space-y-8 text-right" dir="rtl">
    <div>
      <h1 class="text-2xl font-black text-stone-100">
        مدیریت هوشمند کوپن‌ها و تخفیف‌ها
      </h1>
      <p class="text-xs text-stone-400 mt-1">
        تعریف انواع تخفیف‌های مستقیم، شرطی (وزن و زمان) و کدهای هدیه دستی کاربران
      </p>
    </div>

    <div v-if="status === 'pending' && coupons.length === 0" class="space-y-6">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <BaseSkeleton v-for="i in 4" :key="i" class="h-24 rounded-2xl" />
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <BaseSkeleton v-for="i in 3" :key="i" class="h-56 rounded-3xl" />
      </div>
    </div>

    <div
      v-else-if="error && coupons.length === 0"
      class="bg-stone-900/40 border border-stone-800 rounded-2xl p-8 text-center space-y-4"
    >
      <AlertCircle class="w-8 h-8 text-red-400 mx-auto" />
      <p class="text-xs font-bold text-stone-300">
        خطا در دریافت لیست کوپن‌های تخفیف.
      </p>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
        تلاش مجدد
      </BaseButton>
    </div>

    <SectionErrorBoundary
      v-else
      fallback-message="خطایی در نمایش مدیریت کوپن‌ها رخ داد."
    >
      <div class="space-y-8">
        <!-- آمار خلاصه کوپن‌ها -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            class="bg-stone-900/30 border border-stone-800 p-5 rounded-2xl flex items-center justify-between text-right"
          >
            <div class="space-y-1">
              <span class="text-[10px] font-bold text-stone-400 block">
                کل تخفیف‌ها
              </span>
              <span class="text-xl font-black text-stone-100 font-sans">
                {{ toPersianDigits(totalCoupons) }}
              </span>
            </div>
            <div
              class="w-10 h-10 rounded-xl bg-stone-950 border border-stone-850 flex items-center justify-center text-stone-400"
            >
              <Ticket class="w-4 h-4" :stroke-width="1.5" />
            </div>
          </div>

          <div
            class="bg-stone-900/30 border border-stone-800 p-5 rounded-2xl flex items-center justify-between text-right"
          >
            <div class="space-y-1">
              <span class="text-[10px] font-bold text-stone-400 block">
                کوپن‌های فعال
              </span>
              <span class="text-xl font-black text-emerald-400 font-sans">
                {{ toPersianDigits(activeCouponsCount) }}
              </span>
            </div>
            <div
              class="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400"
            >
              <Zap class="w-4 h-4" :stroke-width="1.5" />
            </div>
          </div>

          <div
            class="bg-stone-900/30 border border-stone-800 p-5 rounded-2xl flex items-center justify-between text-right"
          >
            <div class="space-y-1">
              <span class="text-[10px] font-bold text-stone-400 block">
                کدهای هدیه دستی
              </span>
              <span class="text-xl font-black text-gold-400 font-sans">
                {{ toPersianDigits(codeCouponsCount) }}
              </span>
            </div>
            <div
              class="w-10 h-10 rounded-xl bg-gold-500/10 border border-gold-500/20 flex items-center justify-center text-gold-400"
            >
              <Key class="w-4 h-4" :stroke-width="1.5" />
            </div>
          </div>

          <div
            class="bg-stone-900/30 border border-stone-800 p-5 rounded-2xl flex items-center justify-between text-right"
          >
            <div class="space-y-1">
              <span class="text-[10px] font-bold text-stone-400 block">
                تخفیف‌های خط‌خورده
              </span>
              <span class="text-xl font-black text-stone-100 font-sans">
                {{ toPersianDigits(directCouponsCount) }}
              </span>
            </div>
            <div
              class="w-10 h-10 rounded-xl bg-stone-950 border border-stone-850 flex items-center justify-center text-stone-400"
            >
              <Percent class="w-4 h-4" :stroke-width="1.5" />
            </div>
          </div>
        </div>

        <div class="flex justify-between items-center">
          <h2
            class="text-base font-black text-stone-200 flex items-center gap-2"
          >
            <Ticket class="w-5 h-5 text-gold-500" />
            کدهای تخفیف جاری در سیستم
          </h2>
          <BaseButton
            class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-black px-4 py-2 text-xs rounded-xl flex items-center gap-1.5"
            @click="
              resetCreateForm();
              isCreateOpen = true;
            "
          >
            <Plus class="w-4 h-4" />
            تعریف کوپن تخفیف جدید
          </BaseButton>
        </div>

        <div class="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <input
            v-model="couponSearch"
            type="text"
            placeholder="جستجو بر اساس کد کوپن..."
            class="flex-1 bg-stone-900 border border-stone-800 focus:border-gold-500 rounded-xl px-4 py-2 text-xs text-stone-100 outline-none"
          />
          <select
            v-model="couponStatusFilter"
            class="bg-stone-900 border border-stone-800 focus:border-gold-500 rounded-xl px-3.5 py-2 text-xs text-stone-200 outline-none"
          >
            <option value="all">همه وضعیت‌ها</option>
            <option value="active">فعال</option>
            <option value="inactive">غیرفعال</option>
            <option value="expired">منقضی شده</option>
          </select>
        </div>

        <div
          v-if="filteredCoupons.length === 0"
          class="text-center py-16 border border-dashed border-stone-850 bg-stone-900/10 rounded-2xl"
        >
          <p class="text-xs text-stone-500">کوپنی مطابق فیلتر انتخابی یافت نشد.</p>
        </div>

        <div
          v-else
          class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          <div
            v-for="coupon in filteredCoupons"
            :key="coupon.id"
            :class="[
              'relative bg-stone-900/40 border border-stone-800 rounded-3xl overflow-hidden flex flex-col justify-between transition-all duration-300',
              coupon.isActive && !isCouponExpired(coupon)
                ? 'hover:border-gold-500/40'
                : 'opacity-60',
            ]"
          >
            <div
              class="absolute top-1/2 -left-3.5 w-7 h-7 bg-stone-950 border border-stone-800 rounded-full z-10 -translate-y-1/2"
            />
            <div
              class="absolute top-1/2 -right-3.5 w-7 h-7 bg-stone-950 border border-stone-800 rounded-full z-10 -translate-y-1/2"
            />

            <div class="p-5 space-y-3 pb-4">
              <div class="flex items-center justify-between">
                <BaseBadge
                  :class="[
                    'text-[9px] px-2 py-0.5 rounded-full font-bold',
                    coupon.type === 'product_direct'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : coupon.type === 'conditional'
                        ? 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                        : 'bg-gold-500/10 text-gold-400 border-gold-500/20',
                  ]"
                >
                  <span v-if="coupon.type === 'product_direct'">
                    تخفیف مستقیم کالا
                  </span>
                  <span v-else-if="coupon.type === 'conditional'">
                    تخفیف شرطی سیستمی
                  </span>
                  <span v-else>کوپن دستی خریدار</span>
                </BaseBadge>

                <div class="flex items-center gap-1.5">
                  <BaseBadge
                    v-if="isCouponExpired(coupon)"
                    class="bg-red-500/10 text-red-400 border-red-500/20 text-[9px]"
                  >
                    منقضی شده
                  </BaseBadge>
                  <BaseBadge
                    v-else-if="coupon.isActive"
                    class="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[9px]"
                  >
                    فعال
                  </BaseBadge>
                  <BaseBadge
                    v-else
                    class="bg-stone-500/10 text-stone-400 border-stone-500/20 text-[9px]"
                  >
                    غیرفعال
                  </BaseBadge>
                </div>
              </div>

              <div class="text-right">
                <span
                  dir="ltr"
                  class="inline-block text-lg font-black tracking-widest text-gold-500 font-sans"
                >
                  {{ coupon.code }}
                </span>
              </div>

              <div
                class="text-right font-black text-2xl text-stone-100 font-sans"
              >
                <span v-if="coupon.discountType === 'percentage'">
                  {{ toPersianDigits(coupon.discountValue) }}٪ تخفیف
                </span>
                <span v-else>
                  {{ formatPersianNumber(coupon.discountValue) }} تومان
                </span>
              </div>
            </div>

            <div class="border-t border-dashed border-stone-800 mx-4" />

            <div class="p-5 pt-4 space-y-4">
              <div class="space-y-1.5 text-xs text-stone-400">
                <p class="flex items-center gap-1 text-[11px]">
                  <Sparkles class="w-3.5 h-3.5 text-gold-500/70" />
                  <span>
                    محدوده:
                    <b class="text-stone-200">
                      {{
                        coupon.scope === 'espresso'
                          ? 'فقط اسپرسو فله'
                          : coupon.scope === 'section'
                            ? sections.find((s) => s.id === coupon.sectionId)?.title || 'بخش خاص'
                            : 'کل سبد خرید'
                      }}
                    </b>
                  </span>
                </p>

                <p
                  v-if="coupon.minWeightGrams && coupon.minWeightGrams > 0"
                  class="flex items-center gap-1"
                >
                  <Scale class="w-3.5 h-3.5 text-stone-600" />
                  <span>
                    حداقل وزن خرید:
                    <b>
                      {{ formatPersianNumber(coupon.minWeightGrams / 1000) }}
                      کیلوگرم
                    </b>
                  </span>
                </p>

                <p
                  v-if="coupon.minOrderAmount && coupon.minOrderAmount > 0"
                  class="flex items-center gap-1"
                >
                  <DollarSign class="w-3.5 h-3.5 text-stone-600" />
                  <span>
                    حداقل مبلغ خرید:
                    <b>
                      {{ formatPersianNumber(coupon.minOrderAmount) }} تومان
                    </b>
                  </span>
                </p>

                <p
                  v-if="
                    coupon.maxDiscountAmount && coupon.maxDiscountAmount > 0
                  "
                  class="flex items-center gap-1"
                >
                  <DollarSign class="w-3.5 h-3.5 text-stone-600" />
                  <span>
                    سقف تخفیف:
                    <b>
                      {{ formatPersianNumber(coupon.maxDiscountAmount) }} تومان
                    </b>
                  </span>
                </p>

                <p
                  v-if="coupon.validTo"
                  class="flex items-center gap-1 font-sans text-[11px]"
                >
                  <Calendar class="w-3.5 h-3.5 text-stone-600" />
                  <span>معتبر تا: {{ formatPersianJalaliDate(coupon.validTo) }}</span>
                </p>
                <p v-else class="flex items-center gap-1 text-[11px]">
                  <Calendar class="w-3.5 h-3.5 text-stone-600" />
                  <span>بدون محدودیت زمانی</span>
                </p>
              </div>

              <div
                class="flex items-center justify-between border-t border-stone-850 pt-3"
              >
                <button
                  type="button"
                  :disabled="isSubmitting"
                  class="text-stone-400 hover:text-stone-200 transition-colors flex items-center gap-1.5 cursor-pointer text-xs font-bold disabled:opacity-50"
                  @click="handleToggleStatus(coupon.id)"
                >
                  <Loader2
                    v-if="activeActionCouponId === coupon.id"
                    class="w-4 h-4 animate-spin text-gold-500"
                  />
                  <template v-else-if="coupon.isActive">
                    <ToggleRight class="w-5 h-5 text-emerald-500" />
                    <span>فعال</span>
                  </template>
                  <template v-else>
                    <ToggleLeft class="w-5 h-5 text-stone-600" />
                    <span>غیرفعال</span>
                  </template>
                </button>

                <button
                  type="button"
                  :disabled="isSubmitting"
                  class="p-1.5 text-stone-500 hover:text-red-400 hover:bg-red-500/5 rounded-lg border border-stone-850 hover:border-red-500/20 transition-all cursor-pointer disabled:opacity-50"
                  @click="promptDeleteCoupon(coupon.id)"
                >
                  <Trash class="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- مودال تعریف کوپن جدید -->
        <BaseModal
          v-model:open="isCreateOpen"
          max-width-class="sm:max-w-lg"
        >
          <div class="space-y-2 text-right">
            <h3
              class="text-lg font-bold text-gold-500 flex items-center gap-2"
            >
              <Sparkles class="w-5 h-5" />
              تعریف کد تخفیف جدید کلاینت یا سیستم
            </h3>
            <p class="text-xs text-stone-400">
              پارامترها و قوانین کوپن را مشخص نمایید. فیلد تاریخ خالی به منزله
              بدون محدودیت تلقی می‌شود.
            </p>
          </div>

          <form
            class="space-y-4 mt-4"
            dir="rtl"
            @submit.prevent="handleCreateCoupon"
          >
            <div class="space-y-1 text-right">
              <label class="text-xs font-bold text-stone-300">
                کد کوپن (حروف انگلیسی و عدد)
                <span v-if="formType === 'user_code'" class="text-red-500">
                  *
                </span>
              </label>
              <input
                v-model="formCode"
                type="text"
                dir="ltr"
                :placeholder="
                  formType === 'user_code'
                    ? 'مثال: WELCOME'
                    : 'تولید خودکار در صورت عدم ورود کد'
                "
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-4 py-3 text-sm text-stone-100 outline-none text-left font-sans font-black tracking-widest uppercase"
              />
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-1 text-right">
                <label class="text-xs font-bold text-stone-300">نوع کوپن</label>
                <div class="relative">
                  <select
                    v-model="formType"
                    class="w-full bg-stone-950 border border-stone-800 rounded-xl pl-9 pr-3.5 py-3 text-xs text-stone-300 outline-none appearance-none cursor-pointer focus:border-gold-500 font-bold"
                  >
                    <option value="user_code">
                      کوپن تخفیف دستی کاربر در تسویه
                    </option>
                    <option value="product_direct">
                      تخفیف خط‌خورده مستقیم محصول
                    </option>
                    <option value="conditional">
                      تخفیف شرطی حجم و زمان سیستمی
                    </option>
                  </select>
                  <div
                    class="absolute inset-y-0 left-3 flex items-center pointer-events-none text-stone-500"
                  >
                    <ChevronDown class="w-4 h-4" />
                  </div>
                </div>
              </div>

              <div class="space-y-1 text-right">
                <label class="text-xs font-bold text-stone-300">
                  نوع کسر قیمت
                </label>
                <div class="relative">
                  <select
                    v-model="formDiscountType"
                    class="w-full bg-stone-950 border border-stone-800 rounded-xl pl-9 pr-3.5 py-3 text-xs text-stone-300 outline-none appearance-none cursor-pointer focus:border-gold-500 font-bold"
                  >
                    <option value="percentage">درصدی (٪)</option>
                    <option value="fixed">مبلغ ثابت (تومان)</option>
                  </select>
                  <div
                    class="absolute inset-y-0 left-3 flex items-center pointer-events-none text-stone-500"
                  >
                    <ChevronDown class="w-4 h-4" />
                  </div>
                </div>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-1 text-right">
                <label class="text-xs font-bold text-stone-300">
                  {{
                    formDiscountType === 'percentage'
                      ? 'درصد تخفیف (٪)'
                      : 'مبلغ تخفیف (تومان)'
                  }}
                  <span class="text-red-500"> *</span>
                </label>
                <input
                  v-model.number="formDiscountValue"
                  type="number"
                  dir="ltr"
                  class="w-full bg-stone-950 border border-stone-800 rounded-xl px-4 py-3 text-sm text-stone-100 outline-none text-left font-sans focus:border-gold-500"
                />
              </div>

              <div class="space-y-1 text-right">
                <label class="text-xs font-bold text-stone-300">
                  سقف تخفیف (تومان - اختیاری)
                </label>
                <input
                  v-model.number="formMaxDiscountAmount"
                  type="number"
                  dir="ltr"
                  :disabled="formDiscountType === 'fixed'"
                  placeholder="مخصوص تخفیف درصدی"
                  class="w-full bg-stone-950 border border-stone-800 rounded-xl px-4 py-3 text-sm text-stone-100 outline-none text-left font-sans disabled:opacity-40 focus:border-gold-500"
                />
              </div>
            </div>

            <div
              v-if="formType === 'conditional'"
              class="space-y-1 text-right p-4 bg-stone-950/40 border border-stone-800 rounded-xl"
            >
              <label
                class="text-xs font-bold text-stone-300 flex items-center gap-1"
              >
                <Scale class="w-3.5 h-3.5 text-gold-500" />
                حداقل وزن انتخابی پکیج (گرم)
              </label>
              <input
                v-model.number="formMinWeightGrams"
                type="number"
                dir="ltr"
                placeholder="مثال: ۵۰۰۰ برای ۵ کیلوگرم"
                class="w-full bg-stone-900 border border-stone-800 rounded-xl px-4 py-3 text-xs text-stone-100 outline-none text-left font-sans focus:border-gold-500"
              />
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-1 text-right">
                <label
                  class="text-xs font-bold text-stone-300 flex items-center gap-1"
                >
                  <Calendar class="w-3.5 h-3.5 text-stone-500" />
                  فعال از تاریخ (شمسی)
                </label>
                <input
                  v-model="formValidFrom"
                  type="text"
                  dir="ltr"
                  placeholder="1405/04/11"
                  class="w-full bg-stone-950 border border-stone-800 rounded-xl px-4 py-3 text-sm text-stone-100 outline-none text-center font-sans tracking-wide focus:border-gold-500"
                />
              </div>

              <div class="space-y-1 text-right">
                <label
                  class="text-xs font-bold text-stone-300 flex items-center gap-1"
                >
                  <Calendar class="w-3.5 h-3.5 text-stone-500" />
                  منقضی در تاریخ (شمسی)
                </label>
                <input
                  v-model="formValidTo"
                  type="text"
                  dir="ltr"
                  placeholder="1405/04/11"
                  class="w-full bg-stone-950 border border-stone-800 rounded-xl px-4 py-3 text-sm text-stone-100 outline-none text-center font-sans tracking-wide focus:border-gold-500"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="space-y-1 text-right">
                <label class="text-xs font-bold text-stone-300">محدوده اعمال تخفیف</label>
                <div class="relative">
                  <select
                    v-model="formScope"
                    class="w-full bg-stone-950 border border-stone-800 rounded-xl pl-9 pr-3.5 py-3 text-xs text-stone-300 outline-none appearance-none cursor-pointer focus:border-gold-500 font-bold"
                  >
                    <option value="all">کل سبد خرید</option>
                    <option value="espresso">فقط اسپرسو فله</option>
                    <option value="section">بخش خاص (فوری / پودریجات)</option>
                  </select>
                  <div
                    class="absolute inset-y-0 left-3 flex items-center pointer-events-none text-stone-500"
                  >
                    <ChevronDown class="w-4 h-4" />
                  </div>
                </div>
              </div>

              <div class="space-y-1 text-right">
                <label class="text-xs font-bold text-stone-300">حداقل مبلغ (تومان - اختیاری)</label>
                <input
                  v-model.number="formMinOrderAmount"
                  type="number"
                  min="0"
                  dir="ltr"
                  placeholder="مثلاً 1000000"
                  class="w-full bg-stone-950 border border-stone-800 rounded-xl px-4 py-3 text-xs text-stone-100 outline-none text-left font-sans focus:border-gold-500"
                />
              </div>
            </div>

            <div v-if="formScope === 'espresso'" class="space-y-1 text-right">
              <label class="text-xs font-bold text-stone-300">کالای هدف اسپرسو</label>
              <div class="relative">
                <select
                  v-model="formProductId"
                  class="w-full bg-stone-950 border border-stone-800 rounded-xl pl-9 pr-3.5 py-3 text-xs text-stone-300 outline-none appearance-none cursor-pointer focus:border-gold-500 font-bold"
                >
                  <option v-for="p in products" :key="p.id" :value="p.id">
                    {{ p.name }}
                  </option>
                </select>
                <div
                  class="absolute inset-y-0 left-3 flex items-center pointer-events-none text-stone-500"
                >
                  <ChevronDown class="w-4 h-4" />
                </div>
              </div>
            </div>

            <div v-else-if="formScope === 'section'" class="space-y-1 text-right">
              <label class="text-xs font-bold text-stone-300">بخش هدف</label>
              <div class="relative">
                <select
                  v-model="formSectionId"
                  class="w-full bg-stone-950 border border-stone-800 rounded-xl pl-9 pr-3.5 py-3 text-xs text-stone-300 outline-none appearance-none cursor-pointer focus:border-gold-500 font-bold"
                >
                  <option v-for="s in sections" :key="s.id" :value="s.id">
                    {{ s.title }}
                  </option>
                </select>
                <div
                  class="absolute inset-y-0 left-3 flex items-center pointer-events-none text-stone-500"
                >
                  <ChevronDown class="w-4 h-4" />
                </div>
              </div>
            </div>

            <div
              v-if="formType === 'user_code'"
              class="flex items-center gap-2.5 p-3.5 bg-stone-950/40 border border-stone-800 rounded-xl text-right"
            >
              <input
                id="allowStacking"
                v-model="formAllowStacking"
                type="checkbox"
                class="w-4 h-4 rounded border-stone-800 text-gold-500 accent-gold-500 bg-stone-950 cursor-pointer shrink-0"
              />
              <label
                for="allowStacking"
                class="text-xs font-bold text-stone-300 cursor-pointer select-none"
              >
                امکان همپوشانی (Stacking) با تخفیف‌های مستقیم فروشگاه فعال باشد؟
              </label>
            </div>

            <div
              v-if="formError"
              class="text-xs text-red-400 bg-red-500/10 border border-red-500/20 p-3 rounded-xl font-bold"
            >
              {{ formError }}
            </div>

            <div
              class="border-t border-stone-800 pt-4 mt-6 flex justify-end gap-2"
            >
              <BaseButton
                type="button"
                variant="ghost"
                class="text-stone-400 hover:text-stone-200 text-xs"
                @click="isCreateOpen = false"
              >
                انصراف
              </BaseButton>
              <BaseButton
                type="submit"
                :disabled="isSubmitting"
                class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-black px-5 py-2.5 rounded-xl text-xs"
              >
                {{ isSubmitting ? 'در حال ثبت...' : 'تعریف نهایی کوپن تخفیف' }}
              </BaseButton>
            </div>
          </form>
        </BaseModal>

        <BaseConfirmModal
          :open="Boolean(confirmDeleteCouponId)"
          title="حذف کوپن تخفیف"
          description="آیا از حذف دائمی این کوپن اطمینان دارید؟"
          :is-loading="isSubmitting"
          @update:open="(val) => !val && (confirmDeleteCouponId = null)"
          @confirm="executeDeleteCoupon"
        />
      </div>
    </SectionErrorBoundary>
  </div>
</template>
