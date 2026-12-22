<script setup lang="ts">
import {
  Lock,
  User,
  Loader2,
  AlertCircle,
  Coffee,
  Eye,
  EyeOff,
} from 'lucide-vue-next';

useSeoMeta({
  robots: 'noindex, nofollow',
});

const route = useRoute();
const { setAuthStatus } = useAuthState();

const username = ref('');
const password = ref('');
const showPassword = ref(false);
const errorMsg = ref<string | null>(null);
const isSubmitting = ref(false);

async function handleSubmit() {
  if (isSubmitting.value) return;
  errorMsg.value = null;

  const parsed = AdminLoginInputSchema.safeParse({
    username: username.value,
    password: password.value,
  });
  if (!parsed.success) {
    errorMsg.value =
      parsed.error.issues[0]?.message || 'لطفاً نام کاربری و رمز عبور را وارد کنید.';
    return;
  }

  isSubmitting.value = true;
  try {
    const res = await $fetch<{
      success: boolean;
      authStatus: GlobalStatusBarData;
    }>('/api/admin/auth/login', {
      method: 'POST',
      body: parsed.data,
    });

    if (res.authStatus) {
      setAuthStatus(res.authStatus);
    }

    const rawCallback =
      typeof route.query.callbackUrl === 'string'
        ? route.query.callbackUrl
        : '';
    const isSafeInternalCallback =
      rawCallback.startsWith('/') &&
      !rawCallback.startsWith('//') &&
      !rawCallback.includes('\\');
    const callbackUrl = isSafeInternalCallback ? rawCallback : '/admin';
    await navigateTo(callbackUrl);
  } catch (err) {
    errorMsg.value = extractErrorMessage(
      err,
      'نام کاربری یا رمز عبور اشتباه است.',
    );
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div
    class="min-h-[82vh] bg-stone-950 flex flex-col justify-center items-center p-4 relative overflow-hidden"
    dir="rtl"
  >
    <div
      class="absolute top-0 left-1/4 w-96 h-96 bg-gold-500/5 rounded-full blur-3xl pointer-events-none"
    />
    <div
      class="absolute bottom-0 right-1/4 w-96 h-96 bg-gold-500/5 rounded-full blur-3xl pointer-events-none"
    />

    <SectionErrorBoundary
      fallback-message="خطایی در بارگذاری فرم ورود رخ داد."
      wrapper-class="w-full max-w-md relative z-10"
    >
      <div
        class="w-full max-w-md bg-stone-900/40 border border-stone-800/80 rounded-3xl p-8 backdrop-blur-md relative z-10 space-y-6"
      >
      <div class="text-center space-y-3">
        <div
          class="w-14 h-14 rounded-2xl bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center mx-auto"
        >
          <Coffee class="w-7 h-7" :stroke-width="1.5" />
        </div>
        <div class="space-y-1">
          <h1 class="text-xl font-black text-stone-100">
            ورود به پنل مدیریت
          </h1>
          <p class="text-[11px] text-stone-400">
            لطفاً نام کاربری و رمز عبور خود را وارد کنید
          </p>
        </div>
      </div>

      <form class="space-y-4" @submit.prevent="handleSubmit">
        <div class="space-y-1.5 text-right">
          <label
            class="text-xs font-bold text-stone-300 flex items-center gap-1.5"
          >
            <User class="w-3.5 h-3.5 text-stone-500" />
            نام کاربری
          </label>
          <input
            v-model="username"
            type="text"
            autocomplete="username"
            required
            :disabled="isSubmitting"
            placeholder="نام کاربری"
            class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-4 py-3 text-sm text-stone-100 outline-none transition-all text-right"
          />
        </div>

        <div class="space-y-1.5 text-right">
          <label
            class="text-xs font-bold text-stone-300 flex items-center gap-1.5"
          >
            <Lock class="w-3.5 h-3.5 text-stone-500" />
            رمز عبور
          </label>
          <div class="relative">
            <input
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              dir="ltr"
              required
              :disabled="isSubmitting"
              placeholder="••••••••"
              class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl pl-11 pr-4 py-3 text-sm text-stone-100 outline-none transition-all text-left font-sans"
            />
            <button
              type="button"
              :aria-label="showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'"
              class="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-300 cursor-pointer"
              @click="showPassword = !showPassword"
            >
              <EyeOff v-if="showPassword" class="w-4 h-4" />
              <Eye v-else class="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          v-if="errorMsg"
          class="text-xs text-red-400 bg-red-500/10 border border-red-500/20 p-3.5 rounded-xl flex items-center gap-2 text-right font-bold"
        >
          <AlertCircle class="w-4 h-4 shrink-0" />
          <span>{{ errorMsg }}</span>
        </div>

        <div class="pt-2">
          <BaseButton
            type="submit"
            :disabled="isSubmitting"
            class="w-full py-6 text-sm font-black rounded-xl bg-gold-500 hover:bg-gold-600 text-stone-950 flex items-center justify-center gap-2"
          >
            <template v-if="isSubmitting">
              <Loader2 class="w-4 h-4 animate-spin" />
              درحال ورود به سیستم...
            </template>
            <template v-else>ورود به مدیریت</template>
          </BaseButton>
        </div>
      </form>
      </div>
    </SectionErrorBoundary>
  </div>
</template>
