<script setup lang="ts">
import {
  ShieldCheck,
  MessageSquare,
  ShoppingCart,
  DollarSign,
  LogOut,
  Home,
} from 'lucide-vue-next';

interface Props {
  monthSales: number;
  pendingOrdersCount: number;
  pendingCommentsCount: number;
  isLoggingOut?: boolean;
}

defineProps<Props>();

const emit = defineEmits<{
  (e: 'logout'): void;
}>();

const route = useRoute();
const isHomePage = computed(() => route.path === '/');
</script>

<template>
  <div
    class="w-full bg-surface-sunken border-b border-hairline text-ink-soft px-4 py-1.5 text-[11px] relative z-30"
    dir="rtl"
  >
    <div
      class="max-w-7xl mx-auto flex flex-wrap md:flex-nowrap items-center justify-between gap-x-4 gap-y-1.5 min-h-7"
    >
      <div class="flex items-center justify-between md:justify-start gap-3 w-full md:w-auto">
        <NuxtLink
          to="/admin"
          class="inline-flex items-center gap-1.5 text-brass hover:text-brass-hover font-semibold shrink-0 transition-colors"
        >
          <ShieldCheck class="w-3.5 h-3.5" :stroke-width="1.75" />
          <span>حالت مدیریت</span>
        </NuxtLink>

        <div class="flex md:hidden items-center gap-2">
          <NuxtLink
            v-if="!isHomePage"
            to="/"
            class="text-ink-muted hover:text-ink transition-colors inline-flex items-center gap-1"
          >
            <Home class="w-3 h-3" />
            <span>سایت</span>
          </NuxtLink>
          <button
            type="button"
            aria-label="خروج از مدیریت"
            :disabled="isLoggingOut"
            class="text-ink-muted hover:text-destructive transition-colors cursor-pointer disabled:opacity-45"
            @click="emit('logout')"
          >
            <LogOut class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div
        class="flex items-center justify-between md:justify-center gap-3 md:gap-5 w-full md:w-auto pt-1 md:pt-0 border-t border-hairline/60 md:border-t-0 text-ink-muted"
      >
        <div class="inline-flex items-center gap-1">
          <DollarSign class="w-3 h-3 text-brass shrink-0" />
          <span class="hidden sm:inline">فروش ماه:</span>
          <span class="text-ink font-semibold tabular-nums">
            {{ formatPersianNumber(monthSales) }} ت
          </span>
        </div>

        <span class="hidden md:block h-3 w-px bg-hairline" aria-hidden="true" />

        <NuxtLink
          to="/admin/orders"
          class="inline-flex items-center gap-1 hover:text-ink transition-colors"
        >
          <ShoppingCart class="w-3 h-3 shrink-0" />
          <span class="hidden sm:inline">سفارش جدید:</span>
          <span
            :class="[
              'font-semibold tabular-nums',
              pendingOrdersCount > 0 ? 'text-destructive' : 'text-ink-soft',
            ]"
          >
            {{ toPersianDigits(pendingOrdersCount) }}
          </span>
        </NuxtLink>

        <span class="hidden md:block h-3 w-px bg-hairline" aria-hidden="true" />

        <NuxtLink
          to="/admin/comments"
          class="inline-flex items-center gap-1 hover:text-ink transition-colors"
        >
          <MessageSquare class="w-3 h-3 shrink-0" />
          <span class="hidden sm:inline">دیدگاه در انتظار:</span>
          <span
            :class="[
              'font-semibold tabular-nums',
              pendingCommentsCount > 0 ? 'text-brass' : 'text-ink-soft',
            ]"
          >
            {{ toPersianDigits(pendingCommentsCount) }}
          </span>
        </NuxtLink>
      </div>

      <div class="hidden md:flex items-center gap-3 shrink-0">
        <NuxtLink
          v-if="!isHomePage"
          to="/"
          class="text-ink-muted hover:text-ink transition-colors font-medium"
        >
          صفحه اصلی
        </NuxtLink>
        <NuxtLink
          to="/admin"
          class="text-ink hover:text-brass transition-colors font-semibold"
        >
          ورود به پنل
        </NuxtLink>
        <span class="h-3 w-px bg-hairline" aria-hidden="true" />
        <button
          type="button"
          aria-label="خروج از مدیریت"
          title="خروج از مدیریت"
          :disabled="isLoggingOut"
          class="text-ink-muted hover:text-destructive transition-colors cursor-pointer disabled:opacity-45"
          @click="emit('logout')"
        >
          <LogOut class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  </div>
</template>
