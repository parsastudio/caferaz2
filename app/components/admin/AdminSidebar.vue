<script setup lang="ts">
import {
  ChevronRight,
  ChevronLeft,
  LogOut,
  Loader2,
  LayoutDashboard,
  ShoppingBag,
  Users,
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
  { path: '/admin/users', label: 'مشتریان', icon: Users },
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
      :style="{ width: isCollapsed ? '72px' : '256px' }"
      class="hidden md:flex relative h-screen sticky top-0 bg-surface-sunken border-l border-hairline flex-col justify-between py-6 shrink-0 z-40 select-none transition-[width] duration-200"
    >
      <button
        type="button"
        :aria-label="isCollapsed ? 'باز کردن منو' : 'جمع کردن منو'"
        class="absolute top-7 -left-3 size-6 rounded-md bg-surface-elevated hover:bg-brass text-ink-soft hover:text-primary-foreground items-center justify-center border border-hairline-strong cursor-pointer transition-colors z-50 flex"
        @click="isCollapsed = !isCollapsed"
      >
        <ChevronLeft v-if="isCollapsed" class="w-3.5 h-3.5" />
        <ChevronRight v-else class="w-3.5 h-3.5" />
      </button>

      <div class="space-y-8 px-3">
        <div
          :class="[
            'flex items-center gap-2.5 px-2',
            isCollapsed ? 'justify-center' : 'justify-start',
          ]"
        >
          <Coffee class="w-5 h-5 text-brass shrink-0" :stroke-width="1.6" />
          <div v-if="!isCollapsed" class="flex flex-col">
            <span class="text-sm font-black text-ink leading-none">
              کافه راز
            </span>
            <span class="text-[10px] text-ink-muted font-medium mt-1">
              مدیریت فروشگاه
            </span>
          </div>
        </div>

        <nav class="space-y-0.5">
          <NuxtLink
            v-for="item in menuItems"
            :key="item.path"
            :to="item.path"
            :title="isCollapsed ? item.label : undefined"
            :aria-current="currentPath === item.path ? 'page' : undefined"
            :class="[
              'flex items-center rounded-lg px-3 py-2.5 cursor-pointer transition-colors duration-150 relative',
              currentPath === item.path
                ? 'text-ink bg-surface-elevated border-r-2 border-brass font-bold'
                : 'text-ink-muted hover:text-ink-soft hover:bg-surface/80 font-medium',
              isCollapsed ? 'justify-center' : 'justify-start gap-3',
            ]"
          >
            <component
              :is="item.icon"
              :class="[
                'w-4 h-4 shrink-0',
                currentPath === item.path ? 'text-brass' : '',
              ]"
              :stroke-width="currentPath === item.path ? 1.9 : 1.5"
            />
            <span v-if="!isCollapsed" class="text-xs truncate">
              {{ item.label }}
            </span>
          </NuxtLink>
        </nav>
      </div>

      <div class="px-3 pt-4 border-t border-hairline space-y-0.5">
        <NuxtLink
          to="/"
          :class="[
            'flex items-center rounded-lg px-3 py-2.5 text-ink-muted hover:bg-surface/80 hover:text-ink transition-colors cursor-pointer',
            isCollapsed ? 'justify-center' : 'justify-start gap-3',
          ]"
        >
          <Home class="w-4 h-4 shrink-0" :stroke-width="1.5" />
          <span v-if="!isCollapsed" class="text-xs font-medium">
            مشاهده وب‌سایت
          </span>
        </NuxtLink>

        <button
          type="button"
          :disabled="isLoggingOut"
          :class="[
            'w-full flex items-center rounded-lg px-3 py-2.5 text-destructive/90 hover:bg-destructive/10 hover:text-destructive transition-colors cursor-pointer text-right border-none bg-transparent outline-none disabled:opacity-45',
            isCollapsed ? 'justify-center' : 'justify-start gap-3',
          ]"
          @click="emit('logout')"
        >
          <Loader2
            v-if="isLoggingOut"
            class="w-4 h-4 shrink-0 animate-spin"
          />
          <LogOut v-else class="w-4 h-4 shrink-0" :stroke-width="1.5" />
          <span v-if="!isCollapsed" class="text-xs font-medium">
            خروج از پنل
          </span>
        </button>
      </div>
    </div>

    <div
      class="md:hidden sticky top-0 z-40 w-full bg-surface-sunken/95 border-b border-hairline backdrop-blur-md px-3 flex items-center gap-4 overflow-x-auto no-scrollbar shrink-0 select-none"
    >
      <NuxtLink
        v-for="item in menuItems"
        :key="item.path"
        :to="item.path"
        :aria-current="currentPath === item.path ? 'page' : undefined"
        :class="[
          'relative py-3 text-xs whitespace-nowrap inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer',
          currentPath === item.path
            ? 'text-ink font-bold'
            : 'text-ink-muted font-medium',
        ]"
      >
        <component
          :is="item.icon"
          :class="['w-3.5 h-3.5 shrink-0', currentPath === item.path ? 'text-brass' : '']"
          :stroke-width="currentPath === item.path ? 1.9 : 1.5"
        />
        <span>{{ item.label }}</span>
        <span
          v-if="currentPath === item.path"
          class="absolute inset-x-0 bottom-0 h-[2px] bg-brass"
        />
      </NuxtLink>

      <div class="flex items-center gap-2 shrink-0 mr-auto py-2">
        <NuxtLink
          to="/"
          aria-label="مشاهده وب‌سایت"
          title="مشاهده وب‌سایت"
          class="p-1.5 text-ink-muted hover:text-brass"
        >
          <Home class="w-4 h-4" />
        </NuxtLink>
        <button
          type="button"
          aria-label="خروج از پنل مدیریت"
          title="خروج از پنل مدیریت"
          :disabled="isLoggingOut"
          class="p-1.5 text-destructive disabled:opacity-45"
          @click="emit('logout')"
        >
          <Loader2 v-if="isLoggingOut" class="w-4 h-4 animate-spin" />
          <LogOut v-else class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
</template>
