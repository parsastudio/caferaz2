<script setup lang="ts">
import {
  ShieldCheck,
  MessageSquare,
  ShoppingCart,
  DollarSign,
  LogOut,
  Home,
} from 'lucide-vue-next';
import { formatPersianNumber, toPersianDigits } from '~/core/normalizers';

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
</script>

<template>
  <div
    class="w-full bg-stone-900/95 border-b border-gold-500/25 text-stone-200 py-3 px-4 sticky top-0 z-40 backdrop-blur-md transition-all duration-300 shadow-lg shadow-black/20"
    dir="rtl"
  >
    <div
      class="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 font-sans text-xs"
    >
      <div class="flex flex-col md:hidden w-full gap-2">
        <div class="flex items-center justify-between w-full">
          <NuxtLink
            to="/admin"
            class="flex items-center gap-1.5 bg-gold-500/10 hover:bg-gold-500/20 text-gold-400 px-2.5 py-1 rounded-lg border border-gold-500/20 font-black text-xs shrink-0 transition-colors"
          >
            <ShieldCheck class="w-3.5 h-3.5 text-gold-500" />
            <span>پنل مدیریت</span>
          </NuxtLink>

          <div class="flex items-center gap-1.5">
            <NuxtLink
              to="/"
              class="bg-stone-800/80 hover:bg-stone-750 text-stone-300 border border-stone-800 font-bold px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 text-[11px]"
            >
              <Home class="w-3 h-3 text-stone-400" />
              <span>مشاهده سایت</span>
            </NuxtLink>

            <button
              type="button"
              :disabled="isLoggingOut"
              class="p-1 text-stone-400 hover:text-red-400 rounded-lg border border-stone-800 transition-all cursor-pointer flex items-center justify-center disabled:opacity-50"
              title="خروج از حساب مدیریت"
              @click="emit('logout')"
            >
              <LogOut class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div
          class="flex items-center justify-between gap-1 w-full pt-1.5 border-t border-stone-800/60 text-[10px]"
        >
          <div class="flex items-center gap-1 text-gold-400 font-sans font-bold">
            <DollarSign class="w-3 h-3 text-gold-500 shrink-0" />
            <span>{{ formatPersianNumber(monthSales) }} ت</span>
          </div>

          <div class="flex items-center gap-1 font-bold">
            <ShoppingCart class="w-3 h-3 text-stone-400 shrink-0" />
            <span
              :class="pendingOrdersCount > 0 ? 'text-red-400' : 'text-stone-400'"
            >
              {{ toPersianDigits(pendingOrdersCount) }} سفارش
            </span>
          </div>

          <div class="flex items-center gap-1 font-bold">
            <MessageSquare class="w-3 h-3 text-stone-400 shrink-0" />
            <span
              :class="
                pendingCommentsCount > 0 ? 'text-amber-400' : 'text-stone-400'
              "
            >
              {{ toPersianDigits(pendingCommentsCount) }} نظر معلق
            </span>
          </div>
        </div>
      </div>

      <div
        class="hidden md:flex md:flex-row md:items-center md:justify-between w-full"
      >
        <div class="flex items-center gap-6">
          <div
            class="flex items-center gap-1.5 bg-gold-500/10 text-gold-400 px-2.5 py-1 rounded-full border border-gold-500/20 font-black"
          >
            <ShieldCheck class="w-3.5 h-3.5" />
            <span>پنل مدیریت کافه راز</span>
          </div>

          <div class="flex items-center gap-4 text-stone-300">
            <div class="flex items-center gap-1">
              <DollarSign class="w-3.5 h-3.5 text-gold-500" />
              <span>فروش این ماه:</span>
              <span class="font-sans font-bold text-gold-400">
                {{ formatPersianNumber(monthSales) }} تومان
              </span>
            </div>

            <div class="flex items-center gap-1">
              <ShoppingCart class="w-3.5 h-3.5 text-stone-500" />
              <span>سفارش جدید:</span>
              <span
                :class="[
                  'font-sans font-bold',
                  pendingOrdersCount > 0
                    ? 'text-red-400 animate-pulse'
                    : 'text-stone-400',
                ]"
              >
                {{ toPersianDigits(pendingOrdersCount) }} مورد
              </span>
            </div>

            <div class="flex items-center gap-1">
              <MessageSquare class="w-3.5 h-3.5 text-stone-500" />
              <span>نظرات در انتظار:</span>
              <span
                :class="[
                  'font-sans font-bold',
                  pendingCommentsCount > 0
                    ? 'text-red-400 animate-pulse'
                    : 'text-stone-400',
                ]"
              >
                {{ toPersianDigits(pendingCommentsCount) }} مورد
              </span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <NuxtLink
            to="/"
            class="bg-stone-800 hover:bg-stone-750 text-stone-300 border border-stone-800 hover:border-stone-700 font-bold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5"
          >
            <Home class="w-3.5 h-3.5 text-stone-400" />
            <span>صفحه اصلی</span>
          </NuxtLink>

          <NuxtLink
            to="/admin"
            class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-black px-4 py-1.5 rounded-lg transition-colors duration-150 shadow shadow-gold-500/10 flex items-center gap-1"
          >
            <span>ورود به پنل ادمین</span>
          </NuxtLink>

          <button
            type="button"
            :disabled="isLoggingOut"
            class="p-1.5 text-stone-400 hover:text-red-400 hover:bg-red-500/5 rounded-lg border border-stone-800 transition-all cursor-pointer flex items-center justify-center disabled:opacity-50"
            title="خروج از مدیریت"
            @click="emit('logout')"
          >
            <LogOut class="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
