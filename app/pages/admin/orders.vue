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
  Search,
  Inbox,
} from 'lucide-vue-next';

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
  default: () => ({ orders: [] }),
});

const orders = computed({
  get: () => data.value.orders,
  set: (next) => {
    data.value.orders = next;
  },
});

const statusFilter = ref<'all' | OrderStatus>('all');
const searchQuery = ref('');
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

const filteredOrders = computed(() => {
  const q = toEnglishDigits(searchQuery.value.trim().toLowerCase());
  return orders.value.filter((o) => {
    const matchStatus =
      statusFilter.value === 'all' ? true : o.status === statusFilter.value;
    if (!matchStatus) return false;
    if (!q) return true;
    return (
      o.id.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      toEnglishDigits(o.customerPhone).includes(q)
    );
  });
});

function getOrderTotalWeight(order: OrderDto): number {
  if (order.items.length > 0) {
    return order.items.reduce((sum, it) => sum + it.weightGrams * it.quantity, 0);
  }
  return order.weightGrams * order.quantity;
}

function getOrderTotalPacks(order: OrderDto): number {
  if (order.items.length > 0) {
    return order.items.reduce((sum, it) => sum + it.quantity, 0);
  }
  return order.quantity;
}

async function handleMaybeRedirect401(err: unknown): Promise<boolean> {
  const statusCode =
    typeof err === 'object' && err !== null && 'statusCode' in err
      ? (err as { statusCode?: number }).statusCode
      : undefined;
  if (statusCode === 401) {
    toast.error('نشست مدیریت منقضی شده است. لطفاً مجدداً وارد شوید.');
    await navigateTo('/admin-login?callbackUrl=/admin/orders');
    return true;
  }
  return false;
}

async function handleStatusChange(
  orderId: string,
  currentStatus: OrderStatus,
  nextStatus: OrderStatus,
) {
  if (updatingId.value || currentStatus === nextStatus) return;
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
    if (await handleMaybeRedirect401(err)) return;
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
    if (await handleMaybeRedirect401(err)) return;
    toast.error(extractErrorMessage(err, 'خطا در حذف سفارش.'));
  } finally {
    updatingId.value = null;
  }
}
</script>

<template>
  <div class="space-y-8 text-right" dir="rtl">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-black text-stone-100">
          مدیریت و پیگیری سفارش‌ها
        </h1>
        <p class="text-xs text-stone-400 mt-1">
          پیگیری سفارشات دریافتی و مدیریت وضعیت آماده‌سازی و ارسال قهوه‌های سفارشی
        </p>
      </div>
      <div class="flex items-center gap-2">
        <div class="relative flex-1 sm:w-64">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="جستجو نام، موبایل یا کد سفارش..."
            class="w-full bg-stone-900 border border-stone-800 focus:border-gold-500 rounded-xl pr-9 pl-3 py-2 text-xs text-stone-100 outline-none"
          />
          <Search class="w-4 h-4 text-stone-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
        <BaseButton size="sm" variant="outline" @click="refresh()">
          <RotateCcw class="w-3.5 h-3.5" />
        </BaseButton>
      </div>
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

    <SectionErrorBoundary
      v-else
      fallback-message="خطایی در نمایش لیست سفارش‌ها رخ داد."
    >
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
                  {{ formatPersianJalaliDate(order.createdAt) }}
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
                <OrderStatusBadge v-else :status="order.status" />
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
                  مشخصات اقلام سفارش:
                </span>
                <div v-if="order.items.length > 0" class="space-y-1.5 text-xs text-stone-300 font-bold">
                  <div
                    v-for="(item, idx) in order.items"
                    :key="`${order.id}-item-${idx}`"
                    class="flex flex-wrap items-center gap-1.5"
                  >
                    <BaseBadge
                      :class="
                        item.itemType === 'standard_sku'
                          ? 'bg-sky-500/10 text-sky-400 border-sky-500/20 text-[9px]'
                          : 'bg-gold-500/10 text-gold-400 border-gold-500/20 text-[9px]'
                      "
                    >
                      {{ item.itemType === 'standard_sku' ? 'بسته‌ای' : 'اسپرسو' }}
                    </BaseBadge>
                    <span v-if="item.itemType === 'standard_sku'">
                      {{ item.itemTitle }}
                      <span v-if="item.unitLabel" class="text-stone-400">({{ item.unitLabel }})</span>
                      × {{ toPersianDigits(item.quantity) }}
                    </span>
                    <span v-else>
                      {{ formatPersianNumber(item.weightGrams) }} گرم {{ item.blend }} ({{ item.grind }}) × {{ toPersianDigits(item.quantity) }}
                    </span>
                  </div>
                </div>
                <div v-else class="space-y-1.5 text-xs text-stone-300 font-bold">
                  <div class="flex items-center gap-1.5">
                    <ShoppingBag class="w-3.5 h-3.5 text-stone-500" />
                    <span>{{ order.grindType }}</span>
                  </div>
                </div>
                <div class="text-stone-400 text-[11px]">
                  <span v-if="getOrderTotalWeight(order) > 0">
                    وزن فله:
                    <span class="text-stone-200 font-sans">
                      {{ formatPersianNumber(getOrderTotalWeight(order)) }} گرم
                    </span>
                    |
                  </span>
                  تعداد کل:
                  <span class="text-stone-200 font-sans">
                    {{ toPersianDigits(getOrderTotalPacks(order)) }} قلم
                  </span>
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
                :disabled="updatingId === order.id || order.status === 'unreviewed' || order.status === 'completed'"
                :class="[
                  'px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border flex items-center gap-1 disabled:opacity-60',
                  order.status === 'unreviewed'
                    ? 'bg-red-500/10 border-red-500/30 text-red-400 font-black'
                    : 'bg-stone-950/40 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700',
                ]"
                @click="handleStatusChange(order.id, order.status, 'unreviewed')"
              >
                <Inbox class="w-3 h-3" />
                <span>بررسی نشده</span>
              </button>

              <button
                type="button"
                :disabled="updatingId === order.id || order.status === 'pending' || order.status === 'completed'"
                :class="[
                  'px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border flex items-center gap-1 disabled:opacity-60',
                  order.status === 'pending'
                    ? 'bg-gold-500/10 border-gold-500/30 text-gold-400 font-black'
                    : 'bg-stone-950/40 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700',
                ]"
                @click="handleStatusChange(order.id, order.status, 'pending')"
              >
                <Clock class="w-3 h-3" />
                <span>در حال انجام</span>
              </button>

              <button
                type="button"
                :disabled="updatingId === order.id || order.status === 'completed' || order.status === 'cancelled'"
                :class="[
                  'px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border flex items-center gap-1 disabled:opacity-60',
                  order.status === 'completed'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-black'
                    : 'bg-stone-950/40 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700',
                ]"
                @click="handleStatusChange(order.id, order.status, 'completed')"
              >
                <Check class="w-3 h-3" />
                <span>تکمیل شده</span>
              </button>

              <button
                type="button"
                :disabled="updatingId === order.id || order.status === 'cancelled' || order.status === 'completed'"
                :class="[
                  'px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border flex items-center gap-1 disabled:opacity-60',
                  order.status === 'cancelled'
                    ? 'bg-stone-500/10 border-stone-500/30 text-stone-400 font-black'
                    : 'bg-stone-950/40 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700',
                ]"
                @click="handleStatusChange(order.id, order.status, 'cancelled')"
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
          description="آیا از حذف دائمی این سفارش اطمینان دارید؟ در صورت بررسی‌نشده یا در حال انجام بودن، موجودی آن به انبار بازگردانده می‌شود."
          :is-loading="Boolean(updatingId)"
          @update:open="(val) => !val && (confirmDeleteOrderId = null)"
          @confirm="executeDeleteOrder"
        />
      </div>
    </SectionErrorBoundary>
  </div>
</template>
