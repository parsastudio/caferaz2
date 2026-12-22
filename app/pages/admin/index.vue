<script setup lang="ts">
import {
  TrendingUp,
  Package,
  Clock,
  MessageSquare,
  Coffee,
  AlertCircle,
  RotateCcw,
} from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

const { setAuthStatus } = useAuthState();

const { data, status, error, refresh } = await useFetch<{
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  totalComments: number;
  activeSectionsCount: number;
  catalogItemCount: number;
  lowStockCatalogCount: number;
  product: ProductDto | null;
  authStatus: GlobalStatusBarData;
}>('/api/admin/dashboard', {
  key: 'admin-dashboard-summary',
});

watch(
  data,
  (val) => {
    if (val?.authStatus) {
      setAuthStatus(val.authStatus);
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="space-y-8" dir="rtl">
    <div>
      <h1 class="text-2xl font-black text-stone-100">پیشخوان سیستم</h1>
      <p class="text-xs text-stone-400 mt-1">
        خلاصه‌ای از وضعیت کلی فروش و بازخورد مشتریان
      </p>
    </div>

    <div v-if="status === 'pending' && !data" class="space-y-8">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
        <BaseSkeleton v-for="i in 4" :key="i" class="h-24 rounded-2xl" />
      </div>
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <BaseSkeleton class="h-52 rounded-2xl" />
        <BaseSkeleton class="h-52 rounded-2xl" />
      </div>
    </div>

    <div
      v-else-if="error"
      class="bg-stone-900/40 border border-stone-800 rounded-2xl p-8 text-center space-y-4"
    >
      <AlertCircle class="w-8 h-8 text-red-400 mx-auto" />
      <p class="text-xs font-bold text-stone-300">
        خطا در دریافت آمار پیشخوان مدیریت.
      </p>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
        تلاش مجدد
      </BaseButton>
    </div>

    <SectionErrorBoundary
      v-else-if="data"
      fallback-message="خطایی در نمایش پیشخوان مدیریت رخ داد."
    >
      <div class="space-y-8">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div
            class="bg-stone-900/40 border border-stone-800 rounded-2xl p-6 flex items-center justify-between"
          >
            <div class="space-y-1">
              <span class="text-xs font-bold text-stone-400 block">
                کل درآمدهای فروش
              </span>
              <span class="text-lg font-black text-gold-500 block font-sans">
                {{ formatPersianNumber(data.totalRevenue) }}
                <span class="text-xs">تومان</span>
              </span>
            </div>
            <div
              class="w-11 h-11 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-center text-gold-500"
            >
              <TrendingUp class="w-5 h-5" :stroke-width="1.5" />
            </div>
          </div>

          <div
            class="bg-stone-900/40 border border-stone-800 rounded-2xl p-6 flex items-center justify-between"
          >
            <div class="space-y-1">
              <span class="text-xs font-bold text-stone-400 block">
                کل سفارش‌های ثبت‌شده
              </span>
              <span class="text-lg font-black text-stone-100 block font-sans">
                {{ toPersianDigits(data.totalOrders) }} سفارش
              </span>
            </div>
            <div
              class="w-11 h-11 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-300"
            >
              <Package class="w-5 h-5" :stroke-width="1.5" />
            </div>
          </div>

          <NuxtLink
            to="/admin/orders"
            class="bg-gold-500/5 hover:bg-gold-500/10 border border-gold-500/20 rounded-2xl p-6 flex items-center justify-between relative overflow-hidden transition-colors"
          >
            <div class="absolute top-0 right-0 w-1.5 h-full bg-gold-500" />
            <div class="space-y-1">
              <span class="text-xs font-bold text-gold-400 block">
                سفارش‌های در حال انجام
              </span>
              <span
                class="text-lg font-black text-gold-500 flex items-center gap-1.5 font-sans tabular-nums"
              >
                {{ toPersianDigits(data.pendingOrders) }} مورد
              </span>
            </div>
            <div
              class="w-11 h-11 rounded-xl bg-gold-500/10 border border-gold-500/20 flex items-center justify-center text-gold-500"
            >
              <Clock class="w-5 h-5" :stroke-width="1.5" />
            </div>
          </NuxtLink>

          <div
            class="bg-stone-900/40 border border-stone-800 rounded-2xl p-6 flex items-center justify-between"
          >
            <div class="space-y-1">
              <span class="text-xs font-bold text-stone-400 block">
                دیدگاه‌های مشتریان
              </span>
              <span class="text-lg font-black text-stone-100 block font-sans">
                {{ toPersianDigits(data.totalComments) }} دیدگاه
              </span>
            </div>
            <div
              class="w-11 h-11 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-300"
            >
              <MessageSquare class="w-5 h-5" :stroke-width="1.5" />
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 xl:grid-cols-2 gap-8">
          <div
            class="bg-stone-900/20 border border-stone-800/80 rounded-2xl p-6 space-y-4"
          >
            <h2 class="text-sm font-black text-stone-200">
              جزئیات موجودی انبار قهوه
            </h2>
            <div v-if="data.product" class="space-y-3 pt-2">
              <div class="flex justify-between items-center text-xs">
                <span class="text-stone-400">نام تجاری کالا:</span>
                <span class="font-bold text-stone-200">
                  {{ data.product.name }}
                </span>
              </div>
              <div class="flex justify-between items-center text-xs">
                <span class="text-stone-400">موجودی دانه عربیکا:</span>
                <span class="font-bold text-gold-400 font-sans tabular-nums">
                  {{
                    toPersianDigits(
                      (data.product.stockArabicaGrams / 1000)
                        .toFixed(1)
                        .replace('.', '٫'),
                    )
                  }}
                  کیلوگرم
                </span>
              </div>
              <div class="flex justify-between items-center text-xs">
                <span class="text-stone-400">موجودی دانه روبوستا:</span>
                <span class="font-bold text-gold-400 font-sans tabular-nums">
                  {{
                    toPersianDigits(
                      (data.product.stockRobustaGrams / 1000)
                        .toFixed(1)
                        .replace('.', '٫'),
                    )
                  }}
                  کیلوگرم
                </span>
              </div>
              <div class="flex justify-between items-center text-xs">
                <span class="text-stone-400">قیمت مبنای عربیکا:</span>
                <span class="font-bold text-stone-300 font-sans">
                  {{
                    formatPersianNumber(
                      data.product.pricing?.pricePerKgArabica ?? 0,
                    )
                  }}
                  تومان / کیلوگرم
                </span>
              </div>
              <div class="flex justify-between items-center text-xs">
                <span class="text-stone-400">قیمت مبنای روبوستا:</span>
                <span class="font-bold text-stone-300 font-sans">
                  {{
                    formatPersianNumber(
                      data.product.pricing?.pricePerKgRobusta ?? 0,
                    )
                  }}
                  تومان / کیلوگرم
                </span>
              </div>
            </div>
            <div
              v-else
              class="text-center py-6 text-xs text-stone-500 border border-dashed border-stone-850 rounded-xl"
            >
              در حال حاضر محصول فعالی برای نمایش موجودی ثبت نشده است.
            </div>
          </div>

          <div
            class="bg-stone-900/20 border border-stone-800/80 rounded-2xl p-6 space-y-4"
          >
            <h2 class="text-sm font-black text-stone-200 flex items-center gap-2">
              <Coffee class="w-4 h-4 text-gold-500" />
              وضعیت بخش‌ها و محصولات بسته‌ای
            </h2>
            <div class="space-y-3 text-xs pt-1">
              <div class="flex justify-between items-center">
                <span class="text-stone-400">بخش‌های فعال فروشگاه:</span>
                <span class="font-bold text-emerald-400 font-sans">
                  {{ toPersianDigits(data.activeSectionsCount) }} بخش
                </span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-stone-400">محصولات فعال فوری و پودریجات:</span>
                <span class="font-bold text-stone-200 font-sans">
                  {{ toPersianDigits(data.catalogItemCount) }} مورد
                </span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-stone-400">اقلام با موجودی کم (≤ ۵ عدد):</span>
                <span
                  :class="[
                    'font-bold font-sans',
                    data.lowStockCatalogCount > 0
                      ? 'text-amber-400'
                      : 'text-emerald-400',
                  ]"
                >
                  {{ toPersianDigits(data.lowStockCatalogCount) }} مورد
                </span>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2 pt-3 border-t border-stone-850">
              <NuxtLink
                to="/admin/sections"
                class="text-center text-[11px] font-bold bg-stone-900 hover:bg-stone-850 border border-stone-800 rounded-xl py-2 text-stone-200 transition-colors"
              >
                مدیریت بخش‌ها
              </NuxtLink>
              <NuxtLink
                to="/admin/catalog"
                class="text-center text-[11px] font-bold bg-stone-900 hover:bg-stone-850 border border-stone-800 rounded-xl py-2 text-stone-200 transition-colors"
              >
                فوری و پودریجات
              </NuxtLink>
              <NuxtLink
                to="/admin/espresso"
                class="text-center text-[11px] font-bold bg-stone-900 hover:bg-stone-850 border border-stone-800 rounded-xl py-2 text-stone-200 transition-colors"
              >
                تنظیمات اسپرسو
              </NuxtLink>
              <NuxtLink
                to="/admin/shipping"
                class="text-center text-[11px] font-bold bg-stone-900 hover:bg-stone-850 border border-stone-800 rounded-xl py-2 text-stone-200 transition-colors"
              >
                هزینه ارسال
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>
    </SectionErrorBoundary>
  </div>
</template>
