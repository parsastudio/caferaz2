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
    class="sticky top-0 z-40 w-full bg-canvas/90 backdrop-blur-md border-b border-hairline"
    dir="rtl"
  >
    <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
      <NuxtLink to="/" class="flex items-center gap-2.5 shrink-0 group">
        <Coffee
          class="w-5 h-5 text-brass transition-transform duration-200 group-hover:scale-105"
          :stroke-width="1.6"
        />
        <span class="text-base font-black text-ink tracking-tight">
          {{ props.brandName }}
        </span>
      </NuxtLink>

      <nav
        v-if="props.activeSections.length > 1"
        aria-label="بخش‌های فروشگاه"
        class="hidden md:flex items-center gap-7 h-full"
      >
        <NuxtLink
          v-for="section in props.activeSections"
          :key="section.id"
          :to="getSectionHref(section)"
          :aria-current="isSectionActive(section) ? 'page' : undefined"
          :class="[
            'relative h-full inline-flex items-center text-[13px] transition-colors whitespace-nowrap',
            isSectionActive(section)
              ? 'text-ink font-bold'
              : 'text-ink-muted hover:text-ink-soft font-medium',
          ]"
        >
          <span>{{ section.title }}</span>
          <span
            v-if="isSectionActive(section)"
            class="absolute inset-x-0 bottom-0 h-[2px] bg-brass"
          />
        </NuxtLink>
      </nav>

      <div class="flex items-center gap-3 shrink-0">
        <NuxtLink
          :to="props.currentUser ? '/profile' : '/login'"
          :aria-label="props.currentUser ? 'پروفایل کاربری' : 'ورود یا ثبت‌نام'"
          class="h-9 px-2.5 rounded-lg text-ink-soft hover:text-ink hover:bg-surface-elevated/60 inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
        >
          <User class="w-4 h-4 text-ink-muted shrink-0" :stroke-width="1.6" />
          <span class="hidden sm:inline max-w-28 truncate">
            {{ props.currentUser ? props.currentUser.name : 'حساب کاربری' }}
          </span>
        </NuxtLink>

        <span class="h-4 w-px bg-hairline" aria-hidden="true" />

        <button
          type="button"
          aria-label="باز کردن سبد خرید"
          class="h-9 px-3 rounded-lg bg-brass hover:bg-brass-hover text-primary-foreground text-xs font-bold inline-flex items-center gap-2 transition-colors active:translate-y-px cursor-pointer"
          @click="emit('openCart')"
        >
          <ShoppingBag class="w-4 h-4 shrink-0" :stroke-width="1.8" />
          <span class="hidden sm:inline">سبد خرید</span>
          <Transition name="pop-scale" mode="out-in">
            <span
              v-if="props.cartCount > 0"
              :key="props.cartCount"
              class="min-w-4 h-4 px-1 rounded-sm bg-canvas/90 text-brass text-[10px] font-bold flex items-center justify-center tabular-nums"
            >
              {{ toPersianDigits(props.cartCount) }}
            </span>
          </Transition>
        </button>
      </div>
    </div>

    <nav
      v-if="props.activeSections.length > 1"
      aria-label="بخش‌های فروشگاه"
      class="md:hidden border-t border-hairline/70 px-4 flex items-center gap-5 overflow-x-auto whitespace-nowrap no-scrollbar"
    >
      <NuxtLink
        v-for="section in props.activeSections"
        :key="section.id"
        :to="getSectionHref(section)"
        :aria-current="isSectionActive(section) ? 'page' : undefined"
        :class="[
          'relative py-2.5 text-xs transition-colors shrink-0',
          isSectionActive(section)
            ? 'text-ink font-bold'
            : 'text-ink-muted font-medium',
        ]"
      >
        <span>{{ section.title }}</span>
        <span
          v-if="isSectionActive(section)"
          class="absolute inset-x-0 bottom-0 h-[2px] bg-brass"
        />
      </NuxtLink>
    </nav>
  </header>
</template>
