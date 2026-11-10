<script setup lang="ts">
import {
  User,
  MapPin,
  Phone,
  Calendar,
  ShoppingBag,
  Loader2,
  Clock,
  Check,
  Trash,
  X,
  AlertCircle,
  RotateCcw,
} from 'lucide-vue-next';
import {
  extractErrorMessage,
  formatPersianNumber,
  toPersianDigits,
} from '~/core/normalizers';
import { formatGregorianToJalaliString } from '~/core/jalali';
import type { OrderDto, OrderStatus } from '~/domain/order.schema';
import type { GlobalStatusBarData } from '~/domain/auth.schema';

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

const toast = useToast();
const { setAuthStatus } = useAuthState();

const { data, status, error, refresh } = await useFetch<{
  orders: OrderDto[];
}>('/api/admin/orders', {
  key: 'admin-orders-list',
});

const orders = ref<OrderDto[]>(data.value?.orders ?? []);

const statusFilter = ref<'all' | OrderStatus>('all');
const updatingId = ref<string | null>(null);
const confirmDeleteOrderId = ref<string | null>(null);

const totalCount = computed(() => orders.value.length);
const unreviewedCount = computed(
  () => orders.value.filter((o) => o.status === 'unreviewed').length,
);
const pendingCount = computed(
  () => orders.value.filter((o) => o.status === 'pending').length,
);
const completedCount = computed(
  () => orders.value.filter((o) => o.status === 'completed').length,
);
const cancelledCount = computed(
  () => orders.value.filter((o) => o.status === 'cancelled').length,
);

const filteredOrders = computed(() =>
  orders.value.filter((o) =>
    statusFilter.value === 'all' ? true : o.status === statusFilter.value,
  ),
);

function formatOrderDate(isoStr: string): string {
  return toPersianDigits(formatGregorianToJalaliString(isoStr));
}

async function handleStatusChange(orderId: string, nextStatus: OrderStatus) {
  if (updatingId.value) return;
  updatingId.value = orderId;

  try {
    const res = await $fetch<{
      success: boolean;
      message: string;
      authStatus?: GlobalStatusBarData;
    }>(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: { status: nextStatus },
    });

    orders.value = orders.value.map((o) =>
      o.id === orderId ? { ...o, status: nextStatus } : o,
    );
    if (res.authStatus) {
      setAuthStatus(res.authStatus);
    }
    toast.success(res.message || 'وضعیت سفارش به‌روزرسانی شد.');
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در به‌روزرسانی وضعیت سفارش.'));
  } finally {
    updatingId.value = null;
  }
}

function promptDeleteOrder(orderId: string) {
  if (updatingId.value) return;
  confirmDeleteOrderId.value = orderId;
}

async function executeDeleteOrder() {
  const orderId = confirmDeleteOrderId.value;
  if (!orderId || updatingId.value) return;

  updatingId.value = orderId;
  try {
    const res = await $fetch<{
      success: boolean;
      message: string;
      authStatus?: GlobalStatusBarData;
    }>(`/api/admin/orders/${orderId}`, {
      method: 'DELETE',
    });

    orders.value = orders.value.filter((o) => o.id !== orderId);
    if (res.authStatus) {
      setAuthStatus(res.authStatus);
    }
    toast.success(res.message || 'سفارش با موفقیت حذف شد.');
    confirmDeleteOrderId.value = null;
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در حذف سفارش.'));
  } finally {
    updatingId.value = null;
  }
}
</script>

<template>
  <div class="space-y-8 text-right" dir="rtl">
    <div>
      <h1 class="text-2xl font-black text-stone-100">
        مدیریت و پیگیری سفارش‌ها
      </h1>
      <p class="text-xs text-stone-400 mt-1">
        پیگیری سفارشات دریافتی و مدیریت وضعیت آماده‌سازی و ارسال قهوه‌های سفارشی
      </p>
    </div>

    <div v-if="status === 'pending' && orders.length === 0" class="space-y-4">
      <BaseSkeleton class="h-12 w-full max-w-2xl rounded-2xl" />
      <BaseSkeleton v-for="i in 3" :key="i" class="h-48 w-full rounded-2xl" />
    </div>

    <div
      v-else-if="error && orders.length === 0"
      class="bg-stone-900/40 border border-stone-800 rounded-2xl p-8 text-center space-y-4"
    >
      <AlertCircle class="w-8 h-8 text-red-400 mx-auto" />
      <p class="text-xs font-bold text-stone-300">
        خطا در دریافت لیست سفارش‌ها.
      </p>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
        تلاش مجدد
      </BaseButton>
    </div>

    <NuxtErrorBoundary v-else>
      <div class="space-y-6">
        <!-- تب‌های فیلتر وضعیت -->
        <div
          class="flex flex-wrap items-center gap-2 bg-stone-900/40 p-1 rounded-2xl border border-stone-850 max-w-3xl select-none"
        >
          <button
            type="button"
            :class="[
              'px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer',
              statusFilter === 'all'
                ? 'bg-gold-500 text-stone-950 font-black shadow'
                : 'text-stone-400 hover:text-stone-200',
            ]"
            @click="statusFilter = 'all'"
          >
            همه سفارش‌ها ({{ toPersianDigits(totalCount) }})
          </button>

          <button
            type="button"
            :class="[
              'px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5',
              statusFilter === 'unreviewed'
                ? 'bg-gold-500 text-stone-950 font-black shadow'
                : 'text-stone-400 hover:text-stone-200',
            ]"
            @click="statusFilter = 'unreviewed'"
          >
            بررسی نشده ({{ toPersianDigits(unreviewedCount) }})
            <span
              v-if="unreviewedCount > 0"
              class="w-2 h-2 rounded-full bg-red-500 animate-pulse"
            />
          </button>

          <button
            type="button"
            :class="[
              'px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer',
              statusFilter === 'pending'
                ? 'bg-gold-500 text-stone-950 font-black shadow'
                : 'text-stone-400 hover:text-stone-200',
            ]"
            @click="statusFilter = 'pending'"
          >
            در حال انجام ({{ toPersianDigits(pendingCount) }})
          </button>

          <button
            type="button"
            :class="[
              'px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer',
              statusFilter === 'completed'
                ? 'bg-gold-500 text-stone-950 font-black shadow'
                : 'text-stone-400 hover:text-stone-200',
            ]"
            @click="statusFilter = 'completed'"
          >
            تکمیل شده ({{ toPersianDigits(completedCount) }})
          </button>

          <button
            type="button"
            :class="[
              'px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer',
              statusFilter === 'cancelled'
                ? 'bg-gold-500 text-stone-950 font-black shadow'
                : 'text-stone-400 hover:text-stone-200',
            ]"
            @click="statusFilter = 'cancelled'"
          >
            لغو شده ({{ toPersianDigits(cancelledCount) }})
          </button>
        </div>

        <div
          v-if="filteredOrders.length === 0"
          class="text-center py-16 border border-dashed border-stone-850 bg-stone-900/10 rounded-2xl"
        >
          <p class="text-xs text-stone-500">
            سفارشی در این بخش ثبت نشده است.
          </p>
        </div>

        <div v-else class="space-y-4">
          <div
            v-for="order in filteredOrders"
            :key="order.id"
            class="bg-stone-900/30 border border-stone-800 rounded-2xl p-5 space-y-4 text-right"
          >
            <div
              class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-855 pb-3"
            >
              <div class="flex items-center gap-3 flex-wrap">
                <span class="text-sm font-black text-gold-500 font-sans">
                  {{ order.id }}
                </span>
                <span
                  class="text-xs text-stone-500 font-sans flex items-center gap-1.5"
                >
                  <Calendar class="w-3.5 h-3.5 text-stone-600" />
                  {{ formatOrderDate(order.createdAt) }}
                </span>
              </div>

              <div class="flex items-center gap-2">
                <span
                  v-if="updatingId === order.id"
                  class="text-[10px] text-stone-500 flex items-center gap-1"
                >
                  <Loader2 class="w-3.5 h-3.5 animate-spin text-gold-500" />
                  در حال بروزرسانی...
                </span>
                <BaseBadge
                  v-else-if="order.status === 'completed'"
                  class="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px]"
                >
                  تکمیل شده
                </BaseBadge>
                <BaseBadge
                  v-else-if="order.status === 'pending'"
                  class="bg-gold-500/10 text-gold-500 border-gold-500/20 text-[10px] animate-pulse"
                >
                  در حال انجام
                </BaseBadge>
                <BaseBadge
                  v-else-if="order.status === 'unreviewed'"
                  class="bg-red-500/10 text-red-400 border-red-500/20 text-[10px] animate-pulse"
                >
                  بررسی نشده
                </BaseBadge>
                <BaseBadge
                  v-else
                  class="bg-stone-500/10 text-stone-400 border-stone-500/20 text-[10px]"
                >
                  لغو شده
                </BaseBadge>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div class="space-y-2">
                <span class="text-[10px] text-stone-500 font-black block">
                  اطلاعات خریدار:
                </span>
                <div class="space-y-1.5 text-xs text-stone-300 font-bold">
                  <div class="flex items-center gap-1.5">
                    <User class="w-3.5 h-3.5 text-stone-500" />
                    <span>{{ order.customerName }}</span>
                  </div>
                  <div class="flex items-center gap-1.5 font-sans">
                    <Phone class="w-3.5 h-3.5 text-stone-500" />
                    <span>{{ toPersianDigits(order.customerPhone) }}</span>
                  </div>
                </div>
              </div>

              <div class="space-y-2">
                <span class="text-[10px] text-stone-500 font-black block">
                  مشخصات سفارش:
                </span>
                <div class="space-y-1.5 text-xs text-stone-300 font-bold">
                  <div class="flex items-center gap-1.5">
                    <ShoppingBag class="w-3.5 h-3.5 text-stone-500" />
                    <span>{{ order.grindType }}</span>
                  </div>
                  <div class="text-stone-400">
                    وزن:
                    <span class="text-stone-200 font-sans">
                      {{ formatPersianNumber(order.weightGrams) }} گرم
                    </span>
                    | تعداد:
                    <span class="text-stone-200 font-sans">
                      {{ toPersianDigits(order.quantity) }} بسته
                    </span>
                  </div>
                </div>
              </div>

              <div class="space-y-2">
                <span class="text-[10px] text-stone-500 font-black block">
                  مبلغ کل فاکتور:
                </span>
                <div class="text-gold-500 font-black text-sm font-sans">
                  {{ formatPersianNumber(order.finalPrice) }} تومان
                </div>
              </div>
            </div>

            <div
              class="flex items-start gap-1.5 bg-stone-950/40 p-3 rounded-xl border border-stone-855"
            >
              <MapPin class="w-4 h-4 text-stone-500 shrink-0 mt-0.5" />
              <span
                class="text-[11px] text-stone-400 leading-relaxed font-medium"
              >
                آدرس تحویل: {{ order.customerAddress }}
              </span>
            </div>

            <div
              class="flex flex-wrap items-center justify-end gap-2 pt-2.5 border-t border-stone-800/40"
            >
              <span class="text-[11px] text-stone-500 font-bold ml-auto">
                تغییر وضعیت سفارش:
              </span>
              <button
                type="button"
                :disabled="updatingId === order.id"
                :class="[
                  'px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border flex items-center gap-1',
                  order.status === 'unreviewed'
                    ? 'bg-red-500/10 border-red-500/30 text-red-400 font-black'
                    : 'bg-stone-950/40 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700',
                ]"
                @click="handleStatusChange(order.id, 'unreviewed')"
              >
                <Clock class="w-3 h-3" />
                <span>بررسی نشده</span>
              </button>

              <button
                type="button"
                :disabled="updatingId === order.id"
                :class="[
                  'px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border flex items-center gap-1',
                  order.status === 'pending'
                    ? 'bg-gold-500/10 border-gold-500/30 text-gold-400 font-black'
                    : 'bg-stone-950/40 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700',
                ]"
                @click="handleStatusChange(order.id, 'pending')"
              >
                <Clock class="w-3 h-3" />
                <span>در حال انجام</span>
              </button>

              <button
                type="button"
                :disabled="updatingId === order.id"
                :class="[
                  'px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border flex items-center gap-1',
                  order.status === 'completed'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-black'
                    : 'bg-stone-950/40 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700',
                ]"
                @click="handleStatusChange(order.id, 'completed')"
              >
                <Check class="w-3 h-3" />
                <span>تکمیل شده</span>
              </button>

              <button
                type="button"
                :disabled="updatingId === order.id"
                :class="[
                  'px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border flex items-center gap-1',
                  order.status === 'cancelled'
                    ? 'bg-stone-500/10 border-stone-500/30 text-stone-400 font-black'
                    : 'bg-stone-950/40 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700',
                ]"
                @click="handleStatusChange(order.id, 'cancelled')"
              >
                <X class="w-3 h-3" />
                <span>لغو شده</span>
              </button>

              <button
                type="button"
                :disabled="updatingId === order.id"
                class="px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border border-red-500/20 text-red-400 bg-red-500/5 hover:bg-red-500/10 flex items-center gap-1"
                @click="promptDeleteOrder(order.id)"
              >
                <Trash class="w-3 h-3" />
                <span>حذف سفارش</span>
              </button>
            </div>
          </div>
        </div>

        <BaseConfirmModal
          :open="Boolean(confirmDeleteOrderId)"
          title="حذف دائمی سفارش"
          description="آیا از حذف دائمی این سفارش از کل سیستم اطمینان دارید؟"
          :is-loading="Boolean(updatingId)"
          @update:open="(val) => !val && (confirmDeleteOrderId = null)"
          @confirm="executeDeleteOrder"
        />
      </div>

      <template #error="{ clearError }">
        <div
          class="bg-stone-900/30 border border-stone-850 rounded-2xl p-6 text-center space-y-3"
        >
          <p class="text-xs font-bold text-stone-300">
            خطایی در نمایش لیست سفارش‌ها رخ داد.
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
