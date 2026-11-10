<script setup lang="ts">
import {
  ShoppingBag,
  Coffee,
  MapPin,
  PhoneCall,
  LogOut,
  Loader2,
  AlertCircle,
  RotateCcw,
} from 'lucide-vue-next';
import { formatPersianNumber, toPersianDigits } from '~/core/normalizers';
import { formatGregorianToJalaliString } from '~/core/jalali';
import type { GlobalStatusBarData, UserDto } from '~/domain/auth.schema';
import type { OrderDto } from '~/domain/order.schema';

const { siteContent } = useSiteData();
const { isLoggingOut, logoutUser, setAuthStatus } = useAuthState();

const pCopy = computed(() => siteContent.value.profile);

const { data, status, error, refresh } = await useFetch<{
  user: UserDto | null;
  orders: OrderDto[];
  authStatus?: GlobalStatusBarData;
}>('/api/profile/orders', {
  key: 'user-profile-orders',
});

if (error.value?.statusCode === 401) {
  await navigateTo('/login');
}

if (data.value?.authStatus) {
  setAuthStatus(data.value.authStatus);
}

watch(data, (val) => {
  if (val?.authStatus) {
    setAuthStatus(val.authStatus);
  }
});

watch(error, async (err) => {
  if (err?.statusCode === 401) {
    await navigateTo('/login');
  }
});

const user = computed(() => data.value?.user ?? null);
const orders = computed(() => data.value?.orders ?? []);
const latestOrder = computed(() => orders.value[0] ?? null);

function formatJalaliDate(isoStr: string | undefined): string {
  if (!isoStr) return '-';
  return toPersianDigits(formatGregorianToJalaliString(isoStr));
}
</script>

<template>
  <div class="min-h-screen bg-stone-950 text-stone-100 py-10 sm:py-12 px-4" dir="rtl">
    <div class="max-w-4xl mx-auto">
      <!-- ۱. وضعیت در حال بارگذاری (اسکلتون هم‌اندازه) -->
      <div v-if="status === 'pending' && !data" class="space-y-8">
        <BaseSkeleton class="h-28 w-full rounded-2xl" />
        <BaseSkeleton class="h-44 w-full rounded-2xl" />
        <div class="space-y-4">
          <BaseSkeleton class="h-8 w-48 rounded-lg" />
          <BaseSkeleton class="h-40 w-full rounded-2xl" />
          <BaseSkeleton class="h-40 w-full rounded-2xl" />
        </div>
      </div>

      <!-- ۲. وضعیت خطا همراه با دکمه تلاش مجدد -->
      <div
        v-else-if="error && error.statusCode !== 401"
        class="bg-stone-900/40 border border-stone-800 rounded-3xl p-8 text-center space-y-4 my-12"
      >
        <div
          class="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto"
        >
          <AlertCircle class="w-6 h-6" />
        </div>
        <p class="text-sm font-bold text-stone-200">
          {{ siteContent.error.errorTitle }}
        </p>
        <BaseButton
          class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-black px-5 py-2 rounded-xl text-xs"
          @click="refresh()"
        >
          <RotateCcw class="w-4 h-4 ml-1.5" />
          {{ siteContent.error.errorRetryBtn }}
        </BaseButton>
      </div>

      <!-- ۳. وضعیت موفق با ErrorBoundary -->
      <NuxtErrorBoundary v-else>
        <div class="space-y-8">
          <div
            class="bg-stone-900/30 border border-stone-800/80 rounded-2xl p-6 md:p-7 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm"
          >
            <div class="flex items-center gap-4">
              <div
                class="w-14 h-14 rounded-2xl bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center shrink-0"
              >
                <Coffee class="w-7 h-7" :stroke-width="1.5" />
              </div>
              <div class="space-y-1">
                <div class="flex items-center gap-2 flex-wrap">
                  <h1 class="text-xl font-black text-stone-100">
                    {{ pCopy.greetingPrefix }}
                    {{ user?.name || pCopy.defaultUserName }}
                  </h1>
                  <BaseBadge
                    class="bg-gold-500/10 text-gold-400 border-gold-500/20 text-[10px] font-bold px-2 py-0.5 rounded-full"
                  >
                    {{ pCopy.userPanelBadge }}
                  </BaseBadge>
                </div>
                <p class="text-xs text-stone-400 font-medium font-sans">
                  {{ pCopy.phoneLabel }}
                  <span class="font-sans">
                    {{ toPersianDigits(user?.phone || '') }}
                  </span>
                  | {{ pCopy.joinDateLabel }}
                  <span class="font-sans">
                    {{ formatJalaliDate(user?.createdAt) }}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              :disabled="isLoggingOut"
              class="text-xs text-red-400 hover:bg-red-500/5 hover:text-red-300 border border-stone-800 hover:border-red-500/20 px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
              @click="logoutUser"
            >
              <Loader2 v-if="isLoggingOut" class="w-4 h-4 animate-spin" />
              <LogOut v-else class="w-4 h-4" />
              <span>{{ pCopy.logoutButton }}</span>
            </button>
          </div>

          <!-- کارت سفارش فعال در جریان -->
          <div
            v-if="
              latestOrder &&
              (latestOrder.status === 'pending' ||
                latestOrder.status === 'unreviewed')
            "
            class="border border-gold-500/20 bg-stone-900/20 relative overflow-hidden rounded-2xl p-6 space-y-4"
          >
            <div
              class="absolute inset-0 bg-gradient-to-r from-gold-500/5 to-transparent pointer-events-none"
            />

            <div class="space-y-1 relative z-10">
              <h2
                class="text-base font-black text-stone-100 flex items-center gap-2"
              >
                <span
                  class="w-2.5 h-2.5 rounded-full bg-gold-500 animate-pulse"
                />
                {{ pCopy.activeOrderTitle }}
                <span class="font-sans text-gold-500">
                  {{ latestOrder.id }}
                </span>
              </h2>
              <p class="text-xs text-stone-400">
                {{ pCopy.activeOrderSubtitle }}
              </p>
            </div>

            <div
              class="bg-stone-950/60 border border-stone-850 p-5 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-5 text-right relative z-10"
            >
              <div class="flex items-start gap-4">
                <div
                  class="w-10 h-10 rounded-xl bg-gold-500/10 text-gold-400 flex items-center justify-center shrink-0"
                >
                  <Coffee class="w-5 h-5" :stroke-width="1.5" />
                </div>
                <div class="space-y-1">
                  <span class="text-xs font-black text-gold-400 block">
                    {{
                      latestOrder.status === 'unreviewed'
                        ? pCopy.activeOrderUnreviewed
                        : pCopy.activeOrderPending
                    }}
                  </span>
                  <p class="text-[11px] text-stone-300 leading-relaxed max-w-2xl">
                    {{ pCopy.activeOrderDesc }}
                  </p>
                </div>
              </div>

              <div
                class="bg-gold-500/10 border border-gold-500/20 px-4 py-2.5 rounded-xl flex items-center gap-2 text-gold-400 text-xs font-black self-end md:self-auto shrink-0"
              >
                <PhoneCall class="w-4 h-4 animate-pulse" />
                {{ pCopy.coordinationCallBadge }}
              </div>
            </div>
          </div>

          <!-- لیست تاریخچه فاکتورها -->
          <div class="space-y-4">
            <div class="flex items-center gap-2">
              <ShoppingBag class="w-5 h-5 text-gold-500" />
              <h2 class="text-base font-black text-stone-200">
                {{ pCopy.invoiceHistoryTitle }} ({{
                  toPersianDigits(orders.length)
                }})
              </h2>
            </div>

            <div v-if="orders.length > 0" class="space-y-4">
              <div
                v-for="order in orders"
                :key="order.id"
                class="bg-stone-900/20 border border-stone-855 p-5 rounded-2xl space-y-4 text-right"
              >
                <div
                  class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-850 pb-3"
                >
                  <div class="flex items-center gap-3 flex-wrap">
                    <span class="text-xs font-black text-gold-500 font-sans">
                      {{ order.id }}
                    </span>
                    <span class="text-[10px] text-stone-500 font-sans">
                      {{ formatJalaliDate(order.createdAt) }}
                    </span>
                  </div>

                  <div class="flex items-center gap-2">
                    <BaseBadge
                      v-if="order.status === 'completed'"
                      class="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px]"
                    >
                      {{ pCopy.statusCompleted }}
                    </BaseBadge>
                    <BaseBadge
                      v-else-if="order.status === 'pending'"
                      class="bg-gold-500/10 text-gold-500 border-gold-500/20 text-[10px] animate-pulse"
                    >
                      {{ pCopy.statusPending }}
                    </BaseBadge>
                    <BaseBadge
                      v-else-if="order.status === 'unreviewed'"
                      class="bg-red-500/10 text-red-400 border-red-500/20 text-[10px] animate-pulse"
                    >
                      {{ pCopy.statusUnreviewed }}
                    </BaseBadge>
                    <BaseBadge
                      v-else
                      class="bg-stone-500/10 text-stone-400 border-stone-500/20 text-[10px]"
                    >
                      {{ pCopy.statusCancelled }}
                    </BaseBadge>
                  </div>
                </div>

                <div
                  class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-bold text-stone-300"
                >
                  <div class="space-y-1">
                    <span class="text-[10px] text-stone-500 block">
                      {{ pCopy.invoiceBlendSpecs }}
                    </span>
                    <p class="text-stone-200">{{ order.grindType }}</p>
                  </div>
                  <div class="space-y-1">
                    <span class="text-[10px] text-stone-500 block">
                      {{ pCopy.invoicePackagingSpecs }}
                    </span>
                    <p class="text-stone-200 font-sans">
                      {{ formatPersianNumber(order.weightGrams) }} گرم (تعداد:
                      {{ toPersianDigits(order.quantity) }} بسته)
                    </p>
                  </div>
                  <div class="space-y-1">
                    <span class="text-[10px] text-stone-500 block">
                      {{ pCopy.invoiceTotalPrice }}
                    </span>
                    <p class="text-gold-500 font-black text-sm font-sans">
                      {{ formatPersianNumber(order.finalPrice) }} تومان
                    </p>
                  </div>
                </div>

                <div
                  class="flex items-start gap-1.5 bg-stone-950/40 p-3 rounded-xl border border-stone-900"
                >
                  <MapPin class="w-4 h-4 text-stone-500 shrink-0 mt-0.5" />
                  <span
                    class="text-[10px] text-stone-400 leading-relaxed font-medium"
                  >
                    {{ pCopy.invoiceDeliveryAddress }}
                    {{ order.customerAddress }}
                  </span>
                </div>
              </div>
            </div>

            <div
              v-else
              class="text-center py-12 border border-dashed border-stone-850 rounded-2xl bg-stone-900/10"
            >
              <p class="text-xs text-stone-500">
                {{ pCopy.emptyHistoryText }}
              </p>
            </div>
          </div>
        </div>

        <template #error="{ clearError }">
          <div
            class="bg-stone-900/30 border border-stone-850 rounded-2xl p-6 text-center space-y-3 my-6"
          >
            <p class="text-xs font-bold text-stone-300">
              {{ siteContent.error.widgetErrorDefault }}
            </p>
            <BaseButton size="sm" variant="outline" @click="clearError()">
              <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
              {{ siteContent.error.widgetErrorRetry }}
            </BaseButton>
          </div>
        </template>
      </NuxtErrorBoundary>
    </div>
  </div>
</template>
