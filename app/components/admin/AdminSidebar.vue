<script setup lang="ts">
import {
  ChevronRight,
  ChevronLeft,
  LogOut,
  Loader2,
  LayoutDashboard,
  ShoppingBag,
  MessageSquare,
  Tag,
  Ticket,
  HelpCircle,
  FileText,
  KeyRound,
  Coffee,
  Home,
  Layers,
  Package,
  Truck,
} from 'lucide-vue-next';

interface Props {
  currentPath: string;
  isLoggingOut?: boolean;
}

defineProps<Props>();

const emit = defineEmits<{
  (e: 'logout'): void;
}>();

const isCollapsed = ref(false);

const menuItems = [
  { path: '/admin', label: 'داشبورد', icon: LayoutDashboard },
  { path: '/admin/orders', label: 'سفارش‌ها', icon: ShoppingBag },
  { path: '/admin/sections', label: 'بخش‌های فروشگاه', icon: Layers },
  { path: '/admin/espresso', label: 'اسپرسو فله', icon: Tag },
  { path: '/admin/catalog', label: 'فوری و پودریجات', icon: Package },
  { path: '/admin/shipping', label: 'هزینه ارسال', icon: Truck },
  { path: '/admin/coupons', label: 'کوپن‌ها', icon: Ticket },
  { path: '/admin/comments', label: 'نظرات', icon: MessageSquare },
  { path: '/admin/faq', label: 'سوالات متداول', icon: HelpCircle },
  { path: '/admin/settings', label: 'متون سایت', icon: FileText },
  { path: '/admin/change-password', label: 'تغییر رمز', icon: KeyRound },
];
</script>

<template>
  <div>
    <!-- ۱. سایدبار دسکتاپ -->
    <div
      :style="{ width: isCollapsed ? '80px' : '280px' }"
      class="hidden md:flex relative h-screen sticky top-0 bg-stone-900 border-l border-stone-800 flex-col justify-between py-6 shrink-0 z-40 select-none transition-[width] duration-200"
    >
      <button
        type="button"
        :aria-label="isCollapsed ? 'باز کردن منو' : 'جمع کردن منو'"
        class="absolute top-8 -left-3.5 w-7 h-7 rounded-full bg-gold-500 hover:bg-gold-600 text-stone-950 items-center justify-center border border-stone-900 shadow-md cursor-pointer transition-colors z-50 flex"
        @click="isCollapsed = !isCollapsed"
      >
        <ChevronLeft v-if="isCollapsed" class="w-4 h-4" />
        <ChevronRight v-else class="w-4 h-4" />
      </button>

      <div class="space-y-8 px-4">
        <div
          :class="[
            'flex items-center gap-3',
            isCollapsed ? 'justify-center' : 'pr-2',
          ]"
        >
          <div
            class="w-10 h-10 rounded-xl bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center shrink-0"
          >
            <Coffee class="w-5 h-5" :stroke-width="1.75" />
          </div>
          <div v-if="!isCollapsed" class="flex flex-col">
            <span
              class="text-sm font-black text-stone-100 tracking-tight leading-none"
            >
              کافه راز
            </span>
            <span class="text-[10px] text-gold-500 font-bold mt-1">
              پنل مدیریت پیشرفته
            </span>
          </div>
        </div>

        <nav class="space-y-1.5">
          <NuxtLink
            v-for="item in menuItems"
            :key="item.path"
            :to="item.path"
            :title="isCollapsed ? item.label : undefined"
            :aria-current="currentPath === item.path ? 'page' : undefined"
            :class="[
              'flex items-center rounded-xl p-3 cursor-pointer transition-colors duration-150 relative',
              currentPath === item.path
                ? 'text-gold-400 bg-gold-500/10 border-r-2 border-gold-500'
                : 'text-stone-400 hover:text-stone-200 hover:bg-stone-850',
              isCollapsed ? 'justify-center' : 'justify-start gap-3.5',
            ]"
          >
            <component
              :is="item.icon"
              class="w-4 h-4 shrink-0"
              :stroke-width="currentPath === item.path ? 2 : 1.5"
            />
            <span v-if="!isCollapsed" class="text-xs font-bold truncate">
              {{ item.label }}
            </span>
          </NuxtLink>
        </nav>
      </div>

      <div class="px-4 space-y-1">
        <NuxtLink
          to="/"
          :class="[
            'flex items-center rounded-xl p-3 text-stone-400 hover:bg-stone-850 hover:text-stone-200 transition-colors cursor-pointer',
            isCollapsed ? 'justify-center' : 'justify-start gap-3.5',
          ]"
        >
          <Home class="w-4 h-4 shrink-0" :stroke-width="1.5" />
          <span v-if="!isCollapsed" class="text-xs font-bold">
            مشاهده وب‌سایت
          </span>
        </NuxtLink>

        <button
          type="button"
          :disabled="isLoggingOut"
          :class="[
            'w-full flex items-center rounded-xl p-3 text-red-400 hover:bg-red-500/5 hover:text-red-300 transition-colors cursor-pointer text-right border-none bg-transparent outline-none disabled:opacity-50',
            isCollapsed ? 'justify-center' : 'justify-start gap-3.5',
          ]"
          @click="emit('logout')"
        >
          <Loader2
            v-if="isLoggingOut"
            class="w-4 h-4 shrink-0 animate-spin"
          />
          <LogOut v-else class="w-4 h-4 shrink-0" />
          <span v-if="!isCollapsed" class="text-xs font-bold">
            خروج از پنل
          </span>
        </button>
      </div>
    </div>

    <!-- ۲. نوار افقی موبایل -->
    <div
      class="md:hidden sticky top-0 z-40 w-full bg-stone-900/95 border-b border-stone-800 backdrop-blur-md px-3 py-2.5 overflow-x-auto flex items-center gap-2 shrink-0 select-none"
    >
      <NuxtLink
        v-for="item in menuItems"
        :key="item.path"
        :to="item.path"
        :aria-current="currentPath === item.path ? 'page' : undefined"
        :class="[
          'px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer',
          currentPath === item.path
            ? 'bg-gold-500 text-stone-950 font-black shadow-sm'
            : 'bg-stone-950/70 text-stone-300 hover:text-stone-100 border border-stone-800',
        ]"
      >
        <component
          :is="item.icon"
          class="w-3.5 h-3.5 shrink-0"
          :stroke-width="currentPath === item.path ? 2.2 : 1.5"
        />
        <span>{{ item.label }}</span>
      </NuxtLink>

      <NuxtLink
        to="/"
        aria-label="مشاهده وب‌سایت"
        title="مشاهده وب‌سایت"
        class="p-2 rounded-xl bg-stone-950/70 text-stone-300 hover:text-gold-400 border border-stone-800 shrink-0 mr-auto"
      >
        <Home class="w-3.5 h-3.5" />
      </NuxtLink>
      <button
        type="button"
        aria-label="خروج از پنل مدیریت"
        title="خروج از پنل مدیریت"
        :disabled="isLoggingOut"
        class="p-2 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 shrink-0 disabled:opacity-50"
        @click="emit('logout')"
      >
        <Loader2 v-if="isLoggingOut" class="w-3.5 h-3.5 animate-spin" />
        <LogOut v-else class="w-3.5 h-3.5" />
      </button>
    </div>
  </div>
</template>
