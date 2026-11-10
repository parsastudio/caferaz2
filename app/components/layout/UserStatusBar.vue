<script setup lang="ts">
import { User, Award, Clock, Home, LogOut } from 'lucide-vue-next';
import type { UserDto } from '~/domain/auth.schema';
import type { SiteLayoutContent } from '~/domain/content.schema';

interface Props {
  user: UserDto;
  pendingUserOrdersCount: number;
  layoutCopy: SiteLayoutContent;
  isLoggingOut?: boolean;
}

defineProps<Props>();

const emit = defineEmits<{
  (e: 'logout'): void;
}>();
</script>

<template>
  <div
    class="w-full bg-stone-900/85 border-b border-stone-800 text-stone-200 py-3 px-4 sticky top-0 z-40 backdrop-blur-md transition-all duration-300 shadow-md"
    dir="rtl"
  >
    <div
      class="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 font-sans text-xs"
    >
      <div class="flex flex-col md:hidden w-full gap-3">
        <div class="flex items-center justify-between w-full">
          <div class="flex items-center gap-1.5 text-stone-300 font-bold">
            <User class="w-3.5 h-3.5 text-gold-500" />
            <span>{{ layoutCopy.welcomeText }}</span>
            <span class="text-stone-100 font-black">{{ user.name }}</span>
          </div>

          <div
            v-if="pendingUserOrdersCount > 0"
            class="flex items-center gap-1 bg-gold-500/10 text-gold-400 px-2 py-0.5 rounded-full border border-gold-500/20 text-[10px] font-bold animate-pulse"
          >
            <Clock class="w-3 h-3" />
            <span>{{ layoutCopy.currentOrderText }}</span>
          </div>
          <div
            v-else
            class="flex items-center gap-1 text-stone-400 text-[10px] font-bold"
          >
            <Award class="w-3.5 h-3.5 text-emerald-500" />
            <span>{{ layoutCopy.loyalCustomerText }}</span>
          </div>
        </div>

        <div
          class="flex items-center justify-end gap-2 pt-2.5 border-t border-stone-800/60 w-full"
        >
          <NuxtLink
            to="/"
            class="bg-stone-850 hover:bg-stone-800 text-stone-300 border border-stone-800 hover:border-stone-700 font-bold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 text-[11px]"
          >
            <Home class="w-3.5 h-3.5 text-stone-400" />
            <span>{{ layoutCopy.homeButton }}</span>
          </NuxtLink>

          <NuxtLink
            to="/profile"
            class="bg-stone-850 hover:bg-stone-800 text-stone-100 border border-stone-800 hover:border-stone-700 font-bold px-4 py-1.5 rounded-lg transition-colors duration-150 flex items-center gap-1 text-[11px]"
          >
            <span>{{ layoutCopy.profileButton }}</span>
          </NuxtLink>

          <button
            type="button"
            :disabled="isLoggingOut"
            class="p-1.5 text-stone-400 hover:text-red-400 hover:bg-red-500/5 rounded-lg border border-stone-855 transition-all cursor-pointer flex items-center justify-center disabled:opacity-50"
            :title="layoutCopy.logoutTitle"
            @click="emit('logout')"
          >
            <LogOut class="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        class="hidden md:flex md:flex-row md:items-center md:justify-between w-full"
      >
        <div class="flex items-center gap-6">
          <div class="flex items-center gap-1.5 text-stone-300 font-bold">
            <User class="w-3.5 h-3.5 text-gold-500" />
            <span>{{ layoutCopy.welcomeText }}</span>
            <span class="text-stone-100 font-black">{{ user.name }}</span>
          </div>

          <div
            v-if="pendingUserOrdersCount > 0"
            class="flex items-center gap-1.5 bg-gold-500/10 text-gold-400 px-3 py-1 rounded-full border border-gold-500/20 font-bold animate-pulse"
          >
            <Clock class="w-3.5 h-3.5" />
            <span>{{ layoutCopy.currentOrderAlertText }}</span>
          </div>
          <div v-else class="flex items-center gap-1.5 text-stone-400">
            <Award class="w-3.5 h-3.5 text-emerald-500" />
            <span>{{ layoutCopy.loyalCustomerText }}</span>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <NuxtLink
            to="/"
            class="bg-stone-800 hover:bg-stone-750 text-stone-300 border border-stone-800 hover:border-stone-700 font-bold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5"
          >
            <Home class="w-3.5 h-3.5 text-stone-400" />
            <span>{{ layoutCopy.homeButton }}</span>
          </NuxtLink>

          <NuxtLink
            to="/profile"
            class="bg-stone-850 hover:bg-stone-800 text-stone-100 border border-stone-800 hover:border-stone-700 font-bold px-4 py-1.5 rounded-lg transition-colors duration-150 flex items-center gap-1"
          >
            <span>{{ layoutCopy.profileButton }}</span>
          </NuxtLink>

          <button
            type="button"
            :disabled="isLoggingOut"
            class="p-1.5 text-stone-400 hover:text-red-400 hover:bg-red-500/5 rounded-lg border border-stone-855 transition-all cursor-pointer flex items-center justify-center disabled:opacity-50"
            :title="layoutCopy.logoutTitle"
            @click="emit('logout')"
          >
            <LogOut class="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
