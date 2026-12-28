<script setup lang="ts">
import {
  Users,
  Cake,
  Search,
  Copy,
  Check,
  Download,
  Phone,
  MapPin,
  AlertCircle,
  RotateCcw,
} from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

const toast = useToast();

const { data, status, error, refresh } = await useFetch<{
  users: AdminUserSummaryDto[];
  total: number;
  serverTodayStr: string;
}>('/api/admin/users', {
  key: 'admin-users-list',
  default: () => ({
    users: [],
    total: 0,
    serverTodayStr: getTehranTodayString(),
  }),
});

const searchQuery = ref('');
const activeFilter = ref<'all' | 'birthday_month' | 'has_birthday' | 'has_orders'>(
  'all',
);
const copiedPhoneId = ref<string | null>(null);
const copiedAllPhones = ref(false);

const currentMonthName = computed(() => {
  const monthNum = getCurrentJalaliMonthNumber(data.value.serverTodayStr);
  return JALALI_MONTH_NAMES[monthNum - 1] ?? '';
});

function isBirthdayThisMonth(birthDate: string | null): boolean {
  return isBirthDateInCurrentJalaliMonth(birthDate, data.value.serverTodayStr);
}

const stats = computed(() => {
  const list = data.value.users;
  return {
    total: data.value.total || list.length,
    withBirthDate: list.filter((u) => Boolean(u.birthDate)).length,
    birthdayThisMonth: list.filter((u) => isBirthdayThisMonth(u.birthDate)).length,
  };
});

const filteredUsers = computed(() => {
  const rawQuery = searchQuery.value.trim().toLowerCase();
  const numericQuery = toEnglishDigits(rawQuery);

  return data.value.users.filter((u) => {
    if (activeFilter.value === 'birthday_month' && !isBirthdayThisMonth(u.birthDate)) {
      return false;
    }
    if (activeFilter.value === 'has_birthday' && !u.birthDate) {
      return false;
    }
    if (activeFilter.value === 'has_orders' && u.ordersCount <= 0) {
      return false;
    }

    if (!rawQuery) return true;

    const nameMatch = u.name.toLowerCase().includes(rawQuery);
    const phoneMatch = toEnglishDigits(u.phone).includes(numericQuery);
    const birthMatch = u.birthDate
      ? toEnglishDigits(u.birthDate).includes(numericQuery)
      : false;

    return nameMatch || phoneMatch || birthMatch;
  });
});

async function copyPhone(user: AdminUserSummaryDto) {
  try {
    await navigator.clipboard.writeText(user.phone);
    copiedPhoneId.value = user.id;
    toast.success(`شماره ${toPersianDigits(user.phone)} کپی شد.`);
    setTimeout(() => {
      if (copiedPhoneId.value === user.id) {
        copiedPhoneId.value = null;
      }
    }, 1800);
  } catch {
    toast.error('امکان کپی شماره در مرورگر وجود ندارد.');
  }
}

async function copyFilteredPhones() {
  const phones = Array.from(
    new Set(filteredUsers.value.map((u) => u.phone).filter(Boolean)),
  );
  if (phones.length === 0) {
    toast.info('شماره‌ای برای کپی وجود ندارد.');
    return;
  }
  try {
    await navigator.clipboard.writeText(phones.join('\n'));
    copiedAllPhones.value = true;
    toast.success(`${toPersianDigits(phones.length)} شماره موبایل کپی شد.`);
    setTimeout(() => {
      copiedAllPhones.value = false;
    }, 2000);
  } catch {
    toast.error('امکان کپی لیست شماره‌ها وجود ندارد.');
  }
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function exportFilteredCsv() {
  if (filteredUsers.value.length === 0) {
    toast.info('کاربری برای خروجی گرفتن وجود ندارد.');
    return;
  }

  const headers = [
    'نام و نام خانوادگی',
    'شماره موبایل',
    'تاریخ تولد شمسی',
    'تعداد سفارش',
    'مجموع خرید (تومان)',
    'تاریخ عضویت',
    'آدرس',
  ];

  const csvRows = [
    headers.map(escapeCsvCell).join(','),
    ...filteredUsers.value.map((u) =>
      [
        u.name,
        u.phone,
        u.birthDate || '',
        u.ordersCount,
        u.totalSpent,
        formatGregorianToJalaliString(u.createdAt),
        u.address || '',
      ]
        .map(escapeCsvCell)
        .join(','),
    ),
  ];

  const blob = new Blob([`\uFEFF${csvRows.join('\r\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `caferaz-users-${data.value.serverTodayStr}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  toast.success('فایل اکسل (CSV) آماده و دانلود شد.');
}
</script>

<template>
  <div class="space-y-8 text-right" dir="rtl">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-black text-ink">لیست مشتریان و کاربران</h1>
        <p class="text-xs text-ink-muted mt-1">
          مشاهده شماره موبایل، تاریخ تولد شمسی، سابقه خرید و خروجی اکسل کاربران
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <BaseButton
          size="sm"
          variant="outline"
          :disabled="filteredUsers.length === 0"
          class="text-xs"
          @click="copyFilteredPhones"
        >
          <Check v-if="copiedAllPhones" class="w-3.5 h-3.5 text-emerald-400" />
          <Copy v-else class="w-3.5 h-3.5" />
          <span>کپی شماره‌ها</span>
        </BaseButton>

        <BaseButton
          size="sm"
          :disabled="filteredUsers.length === 0"
          class="text-xs font-bold"
          @click="exportFilteredCsv"
        >
          <Download class="w-3.5 h-3.5" />
          <span>خروجی CSV</span>
        </BaseButton>

        <BaseButton
          size="sm"
          variant="outline"
          aria-label="تازه‌سازی لیست"
          @click="refresh()"
        >
          <RotateCcw class="w-3.5 h-3.5" />
        </BaseButton>
      </div>
    </div>

    <div v-if="status === 'pending' && data.users.length === 0" class="space-y-6">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <BaseSkeleton v-for="i in 3" :key="i" class="h-24 rounded-2xl" />
      </div>
      <BaseSkeleton class="h-12 w-full rounded-xl" />
      <BaseSkeleton class="h-72 w-full rounded-2xl" />
    </div>

    <div
      v-else-if="error && data.users.length === 0"
      class="bg-surface border border-hairline rounded-2xl p-8 text-center space-y-4"
    >
      <AlertCircle class="w-8 h-8 text-destructive mx-auto" :stroke-width="1.5" />
      <p class="text-xs font-bold text-ink-soft">
        خطا در دریافت لیست کاربران از سرور.
      </p>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1" />
        تلاش مجدد
      </BaseButton>
    </div>

    <SectionErrorBoundary
      v-else
      fallback-message="خطایی در نمایش جدول مشتریان رخ داد."
    >
      <div class="space-y-6">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="bg-surface border border-hairline rounded-2xl p-5 flex items-center justify-between">
            <div class="space-y-1">
              <span class="text-xs font-medium text-ink-muted block">کل کاربران ثبت‌نام‌شده</span>
              <span class="text-2xl font-black text-ink tabular-nums">
                {{ toPersianDigits(stats.total) }}
              </span>
            </div>
            <div class="size-10 rounded-xl bg-surface-sunken border border-hairline flex items-center justify-center text-ink-soft">
              <Users class="w-5 h-5" :stroke-width="1.5" />
            </div>
          </div>

          <div class="bg-surface border border-hairline rounded-2xl p-5 flex items-center justify-between">
            <div class="space-y-1">
              <span class="text-xs font-medium text-ink-muted block">دارای تاریخ تولد ثبت‌شده</span>
              <span class="text-2xl font-black text-brass tabular-nums">
                {{ toPersianDigits(stats.withBirthDate) }}
              </span>
            </div>
            <div class="size-10 rounded-xl bg-brass/10 border border-brass/25 flex items-center justify-center text-brass">
              <Cake class="w-5 h-5" :stroke-width="1.5" />
            </div>
          </div>

          <button
            type="button"
            class="bg-surface hover:border-brass/50 border border-hairline rounded-2xl p-5 flex items-center justify-between text-right transition-colors cursor-pointer"
            @click="activeFilter = activeFilter === 'birthday_month' ? 'all' : 'birthday_month'"
          >
            <div class="space-y-1">
              <span class="text-xs font-medium text-ink-muted block">
                متولدین {{ currentMonthName }} ماه
              </span>
              <span class="text-2xl font-black text-emerald-400 tabular-nums">
                {{ toPersianDigits(stats.birthdayThisMonth) }}
              </span>
            </div>
            <div class="size-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
              <Cake class="w-5 h-5" :stroke-width="1.5" />
            </div>
          </button>
        </div>

        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div class="flex items-center gap-1.5 bg-surface-sunken p-1 rounded-xl border border-hairline overflow-x-auto whitespace-nowrap no-scrollbar">
            <button
              type="button"
              :class="[
                'px-3.5 py-2 rounded-lg text-xs transition-colors cursor-pointer',
                activeFilter === 'all'
                  ? 'bg-brass text-primary-foreground font-bold'
                  : 'text-ink-muted hover:text-ink font-medium',
              ]"
              @click="activeFilter = 'all'"
            >
              همه ({{ toPersianDigits(data.users.length) }})
            </button>
            <button
              type="button"
              :class="[
                'px-3.5 py-2 rounded-lg text-xs transition-colors cursor-pointer',
                activeFilter === 'birthday_month'
                  ? 'bg-brass text-primary-foreground font-bold'
                  : 'text-ink-muted hover:text-ink font-medium',
              ]"
              @click="activeFilter = 'birthday_month'"
            >
              متولدین {{ currentMonthName }} ({{ toPersianDigits(stats.birthdayThisMonth) }})
            </button>
            <button
              type="button"
              :class="[
                'px-3.5 py-2 rounded-lg text-xs transition-colors cursor-pointer',
                activeFilter === 'has_birthday'
                  ? 'bg-brass text-primary-foreground font-bold'
                  : 'text-ink-muted hover:text-ink font-medium',
              ]"
              @click="activeFilter = 'has_birthday'"
            >
              دارای تاریخ تولد ({{ toPersianDigits(stats.withBirthDate) }})
            </button>
            <button
              type="button"
              :class="[
                'px-3.5 py-2 rounded-lg text-xs transition-colors cursor-pointer',
                activeFilter === 'has_orders'
                  ? 'bg-brass text-primary-foreground font-bold'
                  : 'text-ink-muted hover:text-ink font-medium',
              ]"
              @click="activeFilter = 'has_orders'"
            >
              دارای سفارش
            </button>
          </div>

          <div class="relative w-full lg:w-72">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="جستجو نام، موبایل یا سال/ماه تولد..."
              class="w-full bg-surface-sunken border border-hairline-strong focus:border-brass rounded-xl pr-9 pl-3 py-2.5 text-xs text-ink outline-none"
            />
            <Search class="w-4 h-4 text-ink-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div
          v-if="filteredUsers.length === 0"
          class="text-center py-16 border border-dashed border-hairline bg-surface/40 rounded-2xl space-y-2"
        >
          <Users class="w-8 h-8 text-ink-muted/50 mx-auto" :stroke-width="1.4" />
          <p class="text-xs font-bold text-ink-soft">
            کاربری مطابق جستجو یا فیلتر انتخاب‌شده یافت نشد.
          </p>
        </div>

        <template v-else>
          <div class="hidden md:block bg-surface border border-hairline rounded-2xl overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-right text-xs">
                <thead class="bg-surface-sunken border-b border-hairline text-ink-muted">
                  <tr>
                    <th class="px-5 py-3.5 font-semibold">نام مشتری</th>
                    <th class="px-5 py-3.5 font-semibold">شماره موبایل</th>
                    <th class="px-5 py-3.5 font-semibold">تاریخ تولد</th>
                    <th class="px-5 py-3.5 font-semibold">تعداد سفارش</th>
                    <th class="px-5 py-3.5 font-semibold">مجموع خرید</th>
                    <th class="px-5 py-3.5 font-semibold">عضویت</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-hairline">
                  <tr
                    v-for="user in filteredUsers"
                    :key="user.id"
                    class="hover:bg-surface-elevated/40 transition-colors"
                  >
                    <td class="px-5 py-4">
                      <div class="font-bold text-ink">{{ user.name }}</div>
                      <p
                        v-if="user.address"
                        class="text-[11px] text-ink-muted mt-0.5 max-w-xs truncate"
                        :title="user.address"
                      >
                        {{ user.address }}
                      </p>
                    </td>
                    <td class="px-5 py-4">
                      <div class="inline-flex items-center gap-2">
                        <a
                          :href="`tel:${user.phone}`"
                          dir="ltr"
                          class="font-semibold text-ink-soft hover:text-brass tabular-nums transition-colors"
                        >
                          {{ toPersianDigits(user.phone) }}
                        </a>
                        <button
                          type="button"
                          aria-label="کپی شماره موبایل"
                          class="p-1 rounded-md text-ink-muted hover:text-brass hover:bg-surface-elevated cursor-pointer transition-colors"
                          @click="copyPhone(user)"
                        >
                          <Check v-if="copiedPhoneId === user.id" class="w-3.5 h-3.5 text-emerald-400" />
                          <Copy v-else class="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td class="px-5 py-4 tabular-nums">
                      <div v-if="user.birthDate" class="inline-flex items-center gap-2">
                        <span class="font-semibold text-ink-soft">
                          {{ toPersianDigits(user.birthDate) }}
                        </span>
                        <BaseBadge
                          v-if="isBirthdayThisMonth(user.birthDate)"
                          class="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px]"
                        >
                          تولد این ماه
                        </BaseBadge>
                      </div>
                      <span v-else class="text-ink-muted/60">ثبت نشده</span>
                    </td>
                    <td class="px-5 py-4 tabular-nums font-semibold text-ink-soft">
                      {{ toPersianDigits(user.ordersCount) }}
                    </td>
                    <td class="px-5 py-4 tabular-nums font-bold text-brass">
                      {{ formatPersianNumber(user.totalSpent) }}
                      <span class="text-[10px] font-normal text-ink-muted mr-0.5">تومان</span>
                    </td>
                    <td class="px-5 py-4 tabular-nums text-ink-muted">
                      {{ formatPersianJalaliDate(user.createdAt) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="md:hidden space-y-3">
            <article
              v-for="user in filteredUsers"
              :key="user.id"
              class="bg-surface border border-hairline rounded-2xl p-4 space-y-3"
            >
              <div class="flex items-start justify-between gap-2">
                <div>
                  <h2 class="text-sm font-bold text-ink">{{ user.name }}</h2>
                  <span class="text-[11px] text-ink-muted tabular-nums block mt-0.5">
                    عضویت: {{ formatPersianJalaliDate(user.createdAt) }}
                  </span>
                </div>
                <BaseBadge
                  v-if="isBirthdayThisMonth(user.birthDate)"
                  class="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px]"
                >
                  تولد این ماه
                </BaseBadge>
              </div>

              <div class="flex items-center justify-between gap-2 text-xs border-y border-hairline py-2.5">
                <div class="inline-flex items-center gap-1.5">
                  <Phone class="w-3.5 h-3.5 text-ink-muted" />
                  <a :href="`tel:${user.phone}`" dir="ltr" class="font-bold text-ink-soft tabular-nums">
                    {{ toPersianDigits(user.phone) }}
                  </a>
                </div>
                <button
                  type="button"
                  class="text-[11px] text-brass inline-flex items-center gap-1 cursor-pointer"
                  @click="copyPhone(user)"
                >
                  <Check v-if="copiedPhoneId === user.id" class="w-3.5 h-3.5 text-emerald-400" />
                  <Copy v-else class="w-3.5 h-3.5" />
                  <span>{{ copiedPhoneId === user.id ? 'کپی شد' : 'کپی' }}</span>
                </button>
              </div>

              <div class="grid grid-cols-3 gap-2 text-center text-[11px]">
                <div class="rounded-lg bg-surface-sunken p-2">
                  <span class="text-ink-muted block">تاریخ تولد</span>
                  <span class="font-bold text-ink tabular-nums mt-0.5 block">
                    {{ user.birthDate ? toPersianDigits(user.birthDate) : '—' }}
                  </span>
                </div>
                <div class="rounded-lg bg-surface-sunken p-2">
                  <span class="text-ink-muted block">سفارش‌ها</span>
                  <span class="font-bold text-ink tabular-nums mt-0.5 block">
                    {{ toPersianDigits(user.ordersCount) }}
                  </span>
                </div>
                <div class="rounded-lg bg-surface-sunken p-2">
                  <span class="text-ink-muted block">خرید (ت)</span>
                  <span class="font-bold text-brass tabular-nums mt-0.5 block">
                    {{ formatPersianNumber(user.totalSpent) }}
                  </span>
                </div>
              </div>

              <p
                v-if="user.address"
                class="text-[11px] text-ink-muted flex items-start gap-1.5 leading-5"
              >
                <MapPin class="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{{ user.address }}</span>
              </p>
            </article>
          </div>
        </template>
      </div>
    </SectionErrorBoundary>
  </div>
</template>
