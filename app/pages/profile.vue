<script setup lang="ts">
import {
  MapPin,
  LogOut,
  Loader2,
  AlertCircle,
  RotateCcw,
} from 'lucide-vue-next';

useSeoMeta({
  robots: 'noindex, nofollow',
});

definePageMeta({
  middleware: ['user-auth'],
});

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

watch(
  data,
  (val) => {
    if (val?.authStatus) {
      setAuthStatus(val.authStatus);
    }
  },
  { immediate: true },
);

watch(error, async (err) => {
  if (err?.statusCode === 401) {
    await navigateTo('/login');
  }
});

const user = computed(() => data.value?.user ?? null);
const orders = computed(() => data.value?.orders ?? []);
const latestOrder = computed(
  () =>
    orders.value.find(
      (o) => o.status === 'pending' || o.status === 'unreviewed',
    ) ?? null,
);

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
</script>

<template>
  <div class="min-h-screen bg-canvas text-ink py-10 sm:py-14 px-4 sm:px-6" dir="rtl">
    <div class="max-w-4xl mx-auto">
      <div v-if="status === 'pending' && !data" class="space-y-10">
        <BaseSkeleton class="h-24 w-full" />
        <BaseSkeleton class="h-36 w-full" />
        <div class="space-y-6">
          <BaseSkeleton class="h-6 w-48" />
          <BaseSkeleton class="h-36 w-full" />
          <BaseSkeleton class="h-36 w-full" />
        </div>
      </div>

      <div
        v-else-if="error && error.statusCode !== 401"
        class="border-y border-hairline py-14 text-center space-y-4 my-12"
      >
        <AlertCircle class="w-7 h-7 text-destructive mx-auto" :stroke-width="1.5" />
        <p class="text-sm font-bold text-ink">
          {{ siteContent.error.errorTitle }}
        </p>
        <BaseButton size="sm" @click="refresh()">
          <RotateCcw class="w-3.5 h-3.5 ml-1" />
          {{ siteContent.error.errorRetryBtn }}
        </BaseButton>
      </div>

      <SectionErrorBoundary v-else wrapper-class="my-0">
        <div class="space-y-12">
          <header class="pb-8 border-b border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div class="space-y-2">
              <div class="flex items-center gap-3 text-[11px] font-semibold text-brass">
                <span class="w-5 h-px bg-brass/70" aria-hidden="true" />
                <span>{{ pCopy.userPanelBadge }}</span>
              </div>
              <h1 class="text-2xl sm:text-3xl font-black text-ink">
                {{ pCopy.greetingPrefix }} {{ user?.name || pCopy.defaultUserName }}
              </h1>
              <p class="text-xs text-ink-muted tabular-nums flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>
                  {{ pCopy.phoneLabel }}
                  <strong class="text-ink-soft font-medium">{{ toPersianDigits(user?.phone || '') }}</strong>
                </span>
                <span>
                  {{ pCopy.joinDateLabel }}
                  <strong class="text-ink-soft font-medium">{{ formatPersianJalaliDate(user?.createdAt) }}</strong>
                </span>
                <span v-if="user?.birthDate">
                  تاریخ تولد:
                  <strong class="text-ink-soft font-medium">{{ toPersianDigits(user.birthDate) }}</strong>
                </span>
              </p>
            </div>

            <BaseButton
              variant="outline"
              size="sm"
              :disabled="isLoggingOut"
              class="self-start sm:self-auto text-ink-soft hover:text-destructive hover:border-destructive/40"
              @click="logoutUser"
            >
              <Loader2 v-if="isLoggingOut" class="w-3.5 h-3.5 animate-spin" />
              <LogOut v-else class="w-3.5 h-3.5" />
              <span>{{ pCopy.logoutButton }}</span>
            </BaseButton>
          </header>

          <section
            v-if="
              latestOrder &&
              (latestOrder.status === 'pending' ||
                latestOrder.status === 'unreviewed')
            "
            class="border-b border-hairline pb-10 space-y-6"
          >
            <div class="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div class="space-y-1">
                <h2 class="text-base font-bold text-ink">
                  {{ pCopy.activeOrderTitle }}
                  <span class="text-brass tabular-nums mr-1.5">{{ latestOrder.id }}</span>
                </h2>
                <p class="text-xs text-ink-muted">
                  {{
                    latestOrder.status === 'unreviewed'
                      ? pCopy.activeOrderUnreviewed
                      : pCopy.activeOrderPending
                  }}
                </p>
              </div>
              <span class="text-xs font-semibold text-brass">
                {{ pCopy.coordinationCallBadge }}
              </span>
            </div>

            <ol class="grid grid-cols-3 gap-4 text-xs">
              <li class="space-y-2">
                <div class="h-[2px] bg-brass" />
                <span class="font-bold text-ink block">ثبت شده</span>
              </li>
              <li class="space-y-2">
                <div
                  :class="[
                    'h-[2px]',
                    latestOrder.status === 'pending' ? 'bg-brass' : 'bg-hairline-strong',
                  ]"
                />
                <span
                  :class="[
                    'block',
                    latestOrder.status === 'pending'
                      ? 'font-bold text-ink'
                      : 'text-ink-muted',
                  ]"
                >
                  در حال آماده‌سازی
                </span>
              </li>
              <li class="space-y-2">
                <div class="h-[2px] bg-hairline-strong" />
                <span class="text-ink-muted block">تکمیل و ارسال</span>
              </li>
            </ol>

            <p class="text-xs text-ink-muted leading-7 max-w-2xl">
              {{ pCopy.activeOrderDesc }}
            </p>
          </section>

          <section class="space-y-6">
            <div class="flex items-baseline justify-between border-b border-hairline pb-3">
              <h2 class="text-base font-bold text-ink">
                {{ pCopy.invoiceHistoryTitle }}
              </h2>
              <span class="text-xs text-ink-muted tabular-nums">
                {{ toPersianDigits(orders.length) }} سفارش
              </span>
            </div>

            <div v-if="orders.length > 0" class="divide-y divide-hairline">
              <article
                v-for="order in orders"
                :key="order.id"
                class="py-7 first:pt-2 space-y-4 text-right"
              >
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div class="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                    <span class="font-bold text-brass">{{ order.id }}</span>
                    <span class="text-ink-muted">
                      {{ formatPersianJalaliDate(order.createdAt) }}
                    </span>
                  </div>

                  <OrderStatusBadge
                    :status="order.status"
                    :labels="{
                      completed: pCopy.statusCompleted,
                      pending: pCopy.statusPending,
                      unreviewed: pCopy.statusUnreviewed,
                      cancelled: pCopy.statusCancelled,
                    }"
                  />
                </div>

                <ul v-if="order.items.length > 0" class="space-y-2 text-xs">
                  <li
                    v-for="(item, idx) in order.items"
                    :key="`${order.id}-it-${idx}`"
                    class="flex flex-wrap items-baseline justify-between gap-2 text-ink-soft"
                  >
                    <span class="leading-relaxed">
                      <template v-if="item.itemType === 'standard_sku'">
                        <strong class="font-semibold text-ink">{{ item.itemTitle }}</strong>
                        <span v-if="item.unitLabel" class="text-ink-muted mr-1.5">
                          ({{ item.unitLabel }})
                        </span>
                      </template>
                      <template v-else>
                        <strong class="font-semibold text-ink">
                          {{ formatPersianNumber(item.weightGrams) }} گرم {{ item.blend }}
                        </strong>
                        <span class="text-ink-muted mr-1.5">— {{ item.grind }}</span>
                      </template>
                    </span>
                    <span class="text-ink-muted tabular-nums shrink-0">
                      × {{ toPersianDigits(item.quantity) }}
                    </span>
                  </li>
                </ul>

                <p v-else class="text-xs text-ink-soft">
                  {{ order.grindType }}
                </p>

                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs">
                  <div class="flex items-start gap-2 text-ink-muted max-w-xl">
                    <MapPin class="w-3.5 h-3.5 shrink-0 mt-0.5" :stroke-width="1.6" />
                    <span class="leading-6">{{ order.customerAddress }}</span>
                  </div>

                  <div class="shrink-0 text-left sm:text-right tabular-nums">
                    <span v-if="getOrderTotalWeight(order) > 0" class="text-[11px] text-ink-muted block">
                      {{ formatPersianNumber(getOrderTotalWeight(order)) }} گرم / {{ toPersianDigits(getOrderTotalPacks(order)) }} قلم
                    </span>
                    <span class="text-base font-black text-ink">
                      {{ formatPersianNumber(order.finalPrice) }}
                      <span class="text-[11px] font-normal text-ink-muted">تومان</span>
                    </span>
                  </div>
                </div>
              </article>
            </div>

            <div v-else class="py-16 text-center space-y-4">
              <p class="text-sm text-ink-muted">
                {{ pCopy.emptyHistoryText }}
              </p>
              <NuxtLink
                to="/"
                class="inline-flex items-center justify-center bg-brass hover:bg-brass-hover text-primary-foreground font-bold px-5 h-10 rounded-lg text-xs transition-colors"
              >
                مشاهده فروشگاه
              </NuxtLink>
            </div>
          </section>
        </div>
      </SectionErrorBoundary>
    </div>
  </div>
</template>
