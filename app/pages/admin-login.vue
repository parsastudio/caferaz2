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
    class="min-h-[82vh] bg-canvas flex flex-col justify-center items-center px-4 py-12"
    dir="rtl"
  >
    <SectionErrorBoundary
      fallback-message="خطایی در بارگذاری فرم ورود رخ داد."
      wrapper-class="w-full max-w-sm"
    >
      <div class="w-full max-w-sm border border-hairline bg-surface rounded-xl p-7 sm:p-8 space-y-6">
        <div class="space-y-2 text-right">
          <div class="inline-flex items-center gap-2 text-brass text-xs font-bold">
            <Coffee class="w-4 h-4" :stroke-width="1.6" />
            <span>کافه راز</span>
          </div>
          <h1 class="text-xl font-black text-ink">
            ورود به پنل مدیریت
          </h1>
          <p class="text-xs text-ink-muted">
            نام کاربری و رمز عبور مدیریت را وارد کنید.
          </p>
        </div>

        <form class="space-y-4" @submit.prevent="handleSubmit">
          <div class="space-y-1.5 text-right">
            <label class="text-xs font-semibold text-ink-soft inline-flex items-center gap-1.5">
              <User class="w-3.5 h-3.5 text-ink-muted" />
              نام کاربری
            </label>
            <input
              v-model="username"
              type="text"
              autocomplete="username"
              required
              :disabled="isSubmitting"
              placeholder="نام کاربری"
              class="w-full bg-surface-sunken border border-hairline-strong focus:border-brass focus:ring-1 focus:ring-brass/30 rounded-lg px-3.5 py-2.5 text-sm text-ink outline-none text-right"
            />
          </div>

          <div class="space-y-1.5 text-right">
            <label class="text-xs font-semibold text-ink-soft inline-flex items-center gap-1.5">
              <Lock class="w-3.5 h-3.5 text-ink-muted" />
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
                class="w-full bg-surface-sunken border border-hairline-strong focus:border-brass focus:ring-1 focus:ring-brass/30 rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-ink outline-none text-left"
              />
              <button
                type="button"
                :aria-label="showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'"
                class="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" class="w-4 h-4" />
                <Eye v-else class="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            v-if="errorMsg"
            class="text-xs text-destructive bg-destructive/10 border border-destructive/25 p-3 rounded-lg flex items-center gap-2 text-right font-medium"
          >
            <AlertCircle class="w-4 h-4 shrink-0" />
            <span>{{ errorMsg }}</span>
          </div>

          <BaseButton
            type="submit"
            size="lg"
            :disabled="isSubmitting"
            class="w-full h-11 text-sm font-bold"
          >
            <template v-if="isSubmitting">
              <Loader2 class="w-4 h-4 animate-spin" />
              <span>در حال ورود...</span>
            </template>
            <template v-else>ورود به مدیریت</template>
          </BaseButton>
        </form>
      </div>
    </SectionErrorBoundary>
  </div>
</template>
