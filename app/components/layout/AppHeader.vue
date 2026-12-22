<script setup lang="ts">
import { Coffee, ShoppingBag, User } from 'lucide-vue-next';

interface Props {
  brandName: string;
  activeSections: StoreSectionDto[];
  cartCount: number;
  currentUser: UserDto | null;
  currentPath: string;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  openCart: [];
}>();

function getSectionHref(section: StoreSectionDto): string {
  return section.slug === 'espresso' ? '/' : `/${section.slug}`;
}

function isSectionActive(section: StoreSectionDto): boolean {
  const href = getSectionHref(section);
  return props.currentPath === href;
}
</script>

<template>
  <header
    class="sticky top-0 z-40 w-full bg-stone-950/85 backdrop-blur-xl border-b border-stone-800/80 shadow-lg shadow-black/25"
    dir="rtl"
  >
    <div class="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
      <!-- برند -->
      <NuxtLink to="/" class="flex items-center gap-2.5 shrink-0 group">
        <div
          class="w-9 h-9 rounded-xl bg-gold-500/10 border border-gold-500/25 text-gold-400 flex items-center justify-center group-hover:bg-gold-500/20 transition-colors"
        >
          <Coffee class="w-4.5 h-4.5" :stroke-width="2" />
        </div>
        <span class="text-sm sm:text-base font-black text-stone-100 tracking-tight">
          {{ props.brandName }}
        </span>
      </NuxtLink>

      <!-- منوی دسکتاپ بخش‌های فعال -->
      <nav
        v-if="props.activeSections.length > 1"
        aria-label="بخش‌های فروشگاه"
        class="hidden md:flex items-center gap-1 bg-stone-900/70 border border-stone-800/80 p-1 rounded-2xl"
      >
        <NuxtLink
          v-for="section in props.activeSections"
          :key="section.id"
          :to="getSectionHref(section)"
          :aria-current="isSectionActive(section) ? 'page' : undefined"
          :class="[
            'px-4 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap',
            isSectionActive(section)
              ? 'bg-gold-500 text-stone-950 font-black shadow-sm'
              : 'text-stone-300 hover:text-stone-100 hover:bg-stone-850/70',
          ]"
        >
          {{ section.title }}
        </NuxtLink>
      </nav>

      <!-- اکشن‌ها: ورود/پروفایل + سبد خرید -->
      <div class="flex items-center gap-2 shrink-0">
        <NuxtLink
          :to="props.currentUser ? '/profile' : '/login'"
          :aria-label="props.currentUser ? 'پروفایل کاربری' : 'ورود یا ثبت‌نام'"
          class="h-10 px-3 rounded-xl border border-stone-800 bg-stone-900/70 hover:border-stone-700 hover:text-stone-100 text-stone-300 flex items-center gap-1.5 text-xs font-bold transition-colors"
        >
          <User class="w-4 h-4 text-gold-400 shrink-0" />
          <span class="hidden sm:inline max-w-28 truncate">
            {{ props.currentUser ? props.currentUser.name : 'ورود / حساب' }}
          </span>
        </NuxtLink>

        <button
          type="button"
          aria-label="باز کردن سبد خرید"
          class="relative h-10 px-3.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-stone-950 font-black text-xs flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-md shadow-gold-500/15"
          @click="emit('openCart')"
        >
          <ShoppingBag class="w-4 h-4 shrink-0" />
          <span class="hidden sm:inline">سبد خرید</span>
          <Transition name="pop-scale" mode="out-in">
            <span
              v-if="props.cartCount > 0"
              :key="props.cartCount"
              class="min-w-5 h-5 px-1.5 rounded-full bg-stone-950 text-gold-400 text-[10px] font-black flex items-center justify-center font-sans tabular-nums"
            >
              {{ toPersianDigits(props.cartCount) }}
            </span>
          </Transition>
        </button>
      </div>
    </div>

    <!-- نوار Pill افقی موبایل -->
    <nav
      v-if="props.activeSections.length > 1"
      aria-label="بخش‌های فروشگاه"
      class="md:hidden px-4 pb-2.5 flex items-center gap-2 overflow-x-auto whitespace-nowrap no-scrollbar"
    >
      <NuxtLink
        v-for="section in props.activeSections"
        :key="section.id"
        :to="getSectionHref(section)"
        :aria-current="isSectionActive(section) ? 'page' : undefined"
        :class="[
          'px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 border',
          isSectionActive(section)
            ? 'bg-gold-500 text-stone-950 border-gold-500 font-black shadow-sm'
            : 'bg-stone-900/70 text-stone-300 border-stone-800',
        ]"
      >
        {{ section.title }}
      </NuxtLink>
    </nav>
  </header>
</template>
