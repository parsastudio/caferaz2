<script setup lang="ts">
import {
  Smartphone,
  ArrowRight,
  Loader2,
  MessageSquare,
  User,
  MapPin,
  Coffee,
} from 'lucide-vue-next';

useSeoMeta({
  robots: 'noindex, nofollow',
});

const { siteContent } = useSiteData();
const { currentUser, setAuthStatus } = useAuthState();
const { setToken, ensureFormToken } = useFormToken('caferaz_login_form_token');
const toast = useToast();

if (currentUser.value) {
  await navigateTo('/profile');
}

const authCopy = computed(() => siteContent.value.auth);

const mode = ref<'login' | 'register'>('login');
const step = ref<'phone_or_details' | 'otp'>('phone_or_details');

const phone = ref('');
const name = ref('');
const birthDate = ref('');
const address = ref('');
const otp = ref('');
const honeypot = ref('');
const errorMsg = ref<string | null>(null);
const infoMsg = ref<string | null>(null);
const isSubmitting = ref(false);
const otpTimer = ref(0);
let otpInterval: ReturnType<typeof setInterval> | null = null;

function stopOtpTimer() {
  if (otpInterval) {
    clearInterval(otpInterval);
    otpInterval = null;
  }
}

function startOtpTimer(seconds = 120) {
  stopOtpTimer();
  otpTimer.value = seconds;
  if (import.meta.client) {
    otpInterval = setInterval(() => {
      if (otpTimer.value > 0) {
        otpTimer.value -= 1;
      } else {
        stopOtpTimer();
      }
    }, 1000);
  }
}

function formatOtpTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

onUnmounted(() => {
  stopOtpTimer();
});

const { data: tokenData } = await useFetch<{ token: string }>(
  '/api/auth/form-token',
  {
    key: 'login-form-token',
    getCachedData: () => undefined,
  },
);

watch(
  tokenData,
  (val) => {
    if (val?.token) {
      setToken(val.token);
    }
  },
  { immediate: true },
);

function handlePhoneInput(event: Event) {
  const target = event.target as HTMLInputElement;
  phone.value = normalizePhone(target.value);
}

async function sendOtpRequest(cleanPhone: string) {
  const activeToken = await ensureFormToken();
  const res = await $fetch<{ success: boolean; message?: string }>(
    '/api/auth/send-otp',
    {
      method: 'POST',
      body: {
        phone: cleanPhone,
        honeypot: honeypot.value,
        formToken: activeToken,
      },
    },
  );
  if (res?.message?.includes('کد تستی')) {
    toast.info(res.message);
  }
  otp.value = '';
  startOtpTimer(120);
}

async function handlePhoneSubmit() {
  if (isSubmitting.value) return;
  errorMsg.value = null;
  infoMsg.value = null;

  const phoneCheck = IranianPhoneSchema.safeParse(phone.value);
  if (!phoneCheck.success) {
    errorMsg.value =
      phoneCheck.error.issues[0]?.message ||
      'لطفاً یک شماره موبایل معتبر (مانند ۰۹۱۲۳۴۵۶۷۸۹) وارد کنید.';
    return;
  }
  const cleanPhone = phoneCheck.data;
  phone.value = cleanPhone;

  if (mode.value === 'register') {
    const regCheck = RegisterUserInputSchema.omit({ otp: true }).safeParse({
      phone: cleanPhone,
      name: name.value,
      address: address.value,
    });
    if (!regCheck.success) {
      errorMsg.value =
        regCheck.error.issues[0]?.message ||
        'لطفاً نام و آدرس تحویل را به صورت کامل وارد کنید.';
      return;
    }
  }

  isSubmitting.value = true;
  try {
    const checkRes = await $fetch<CheckPhoneResponse>('/api/auth/check-phone', {
      method: 'POST',
      body: { phone: cleanPhone },
    });

    if (mode.value === 'login' && !checkRes.registered) {
      mode.value = 'register';
      infoMsg.value = authCopy.value.unregisteredHint;
      return;
    }

    if (mode.value === 'register' && checkRes.registered) {
      mode.value = 'login';
      infoMsg.value = authCopy.value.registeredHint;
      return;
    }

    await sendOtpRequest(cleanPhone);
    step.value = 'otp';
  } catch (err) {
    errorMsg.value = extractErrorMessage(
      err,
      'خطا در ارسال کد تایید پیامکی.',
    );
    void ensureFormToken(true);
  } finally {
    isSubmitting.value = false;
  }
}

async function handleResendOtp() {
  if (otpTimer.value > 0 || isSubmitting.value) return;
  errorMsg.value = null;
  isSubmitting.value = true;
  try {
    await sendOtpRequest(normalizePhone(phone.value));
  } catch (err) {
    errorMsg.value = extractErrorMessage(
      err,
      'خطا در ارسال مجدد کد تایید.',
    );
    void ensureFormToken(true);
  } finally {
    isSubmitting.value = false;
  }
}

async function handleOtpVerify() {
  if (isSubmitting.value) return;
  errorMsg.value = null;

  const cleanOtp = otp.value.trim();
  if (!/^[0-9]{4}$/.test(cleanOtp)) {
    errorMsg.value = 'لطفاً کد تایید ۴ رقمی را به طور کامل وارد کنید.';
    return;
  }

  const cleanPhone = normalizePhone(phone.value);
  isSubmitting.value = true;

  try {
    if (mode.value === 'register') {
      const res = await $fetch<{
        success: boolean;
        authStatus: GlobalStatusBarData;
      }>('/api/auth/register', {
        method: 'POST',
        body: {
          phone: cleanPhone,
          name: name.value.trim(),
          address: address.value.trim(),
          birthDate: birthDate.value.trim() || undefined,
          otp: cleanOtp,
        },
      });
      if (res.authStatus) {
        setAuthStatus(res.authStatus);
      }
      await navigateTo('/profile');
    } else {
      const res = await $fetch<{
        success: boolean;
        authStatus: GlobalStatusBarData;
      }>('/api/auth/login-otp', {
        method: 'POST',
        body: {
          phone: cleanPhone,
          otp: cleanOtp,
        },
      });
      if (res.authStatus) {
        setAuthStatus(res.authStatus);
      }
      await navigateTo('/profile');
    }
  } catch (err) {
    errorMsg.value = extractErrorMessage(err, 'کد تایید وارد شده اشتباه است.');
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
    <SectionErrorBoundary wrapper-class="w-full max-w-4xl">
      <div class="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 rounded-xl overflow-hidden border border-hairline bg-surface">
        <aside class="hidden md:flex md:col-span-5 bg-paper text-paper-ink p-9 flex-col justify-between">
          <div class="flex items-center justify-between text-[11px] font-bold border-b border-paper-ink/15 pb-3">
            <span class="inline-flex items-center gap-2">
              <Coffee class="w-4 h-4" :stroke-width="1.7" />
              کافه راز
            </span>
            <span>حساب کاربری</span>
          </div>

          <div class="space-y-3 py-8">
            <h2 class="text-2xl font-black leading-snug tracking-tight">
              پیگیری سفارش‌ها،
              <br />
              ساده‌تر از همیشه
            </h2>
            <p class="text-xs text-paper-ink/70 leading-7">
              با ورود از طریق شماره موبایل، تاریخچه خریدها، ترکیب‌های قبلی و وضعیت ارسال سفارش‌های خود را یکجا ببینید.
            </p>
          </div>

          <div class="text-[11px] font-semibold text-paper-ink/65 border-t border-paper-ink/15 pt-3">
            ورود امن با کد یک‌بار مصرف پیامکی
          </div>
        </aside>

        <div class="md:col-span-7 p-7 sm:p-10 space-y-6">
          <div class="space-y-1.5 text-right">
            <div class="md:hidden inline-flex items-center gap-2 text-brass text-xs font-bold mb-1">
              <Coffee class="w-4 h-4" :stroke-width="1.6" />
              <span>کافه راز</span>
            </div>
            <h1 class="text-xl sm:text-2xl font-black text-ink">
              {{ authCopy.loginTitle }}
            </h1>
            <p class="text-xs text-ink-muted">
              {{ authCopy.loginSubtitle }}
            </p>
          </div>

          <Transition name="fade" mode="out-in">
            <form
              v-if="step === 'phone_or_details'"
              :key="mode"
              class="space-y-5"
              @submit.prevent="handlePhoneSubmit"
            >
              <div class="flex items-center gap-6 border-b border-hairline">
                <button
                  type="button"
                  :class="[
                    'relative pb-2.5 text-xs transition-colors cursor-pointer',
                    mode === 'login'
                      ? 'text-ink font-bold'
                      : 'text-ink-muted hover:text-ink-soft font-medium',
                  ]"
                  @click="
                    errorMsg = null;
                    infoMsg = null;
                    mode = 'login';
                  "
                >
                  <span>{{ authCopy.loginTab }}</span>
                  <span
                    v-if="mode === 'login'"
                    class="absolute inset-x-0 bottom-0 h-[2px] bg-brass"
                  />
                </button>
                <button
                  type="button"
                  :class="[
                    'relative pb-2.5 text-xs transition-colors cursor-pointer',
                    mode === 'register'
                      ? 'text-ink font-bold'
                      : 'text-ink-muted hover:text-ink-soft font-medium',
                  ]"
                  @click="
                    errorMsg = null;
                    infoMsg = null;
                    mode = 'register';
                  "
                >
                  <span>{{ authCopy.registerTab }}</span>
                  <span
                    v-if="mode === 'register'"
                    class="absolute inset-x-0 bottom-0 h-[2px] bg-brass"
                  />
                </button>
              </div>

          <div class="sr-only" aria-hidden="true">
            <input
              v-model="honeypot"
              type="text"
              name="company_website_url"
              tabindex="-1"
              autocomplete="off"
            />
          </div>

              <div class="space-y-1.5 text-right">
                <label class="text-xs font-semibold text-ink-soft inline-flex items-center gap-1.5">
                  <Smartphone class="w-3.5 h-3.5 text-ink-muted" />
                  {{ authCopy.phoneLabel }} <span class="text-destructive">*</span>
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  required
                  :value="phone"
                  :disabled="isSubmitting"
                  :placeholder="authCopy.phonePlaceholder"
                  class="w-full bg-surface-sunken border border-hairline-strong focus:border-brass focus:ring-1 focus:ring-brass/30 rounded-lg px-4 py-2.5 text-sm text-ink outline-none text-left tabular-nums"
                  @input="handlePhoneInput"
                />
              </div>

              <template v-if="mode === 'register'">
                <div class="space-y-1.5 text-right">
                  <label class="text-xs font-semibold text-ink-soft inline-flex items-center gap-1.5">
                    <User class="w-3.5 h-3.5 text-ink-muted" />
                    {{ authCopy.nameLabel }} <span class="text-destructive">*</span>
                  </label>
                  <input
                    v-model="name"
                    type="text"
                    required
                    :disabled="isSubmitting"
                    :placeholder="authCopy.namePlaceholder"
                    class="w-full bg-surface-sunken border border-hairline-strong focus:border-brass focus:ring-1 focus:ring-brass/30 rounded-lg px-4 py-2.5 text-sm text-ink outline-none text-right"
                  />
                </div>

                <JalaliBirthDatePicker
                  v-model="birthDate"
                  :disabled="isSubmitting"
                />

                <div class="space-y-1.5 text-right">
                  <label class="text-xs font-semibold text-ink-soft inline-flex items-center gap-1.5">
                    <MapPin class="w-3.5 h-3.5 text-ink-muted" />
                    {{ authCopy.addressLabel }} <span class="text-destructive">*</span>
                  </label>
                  <textarea
                    v-model="address"
                    rows="2"
                    required
                    :disabled="isSubmitting"
                    :placeholder="authCopy.addressPlaceholder"
                    class="w-full bg-surface-sunken border border-hairline-strong focus:border-brass focus:ring-1 focus:ring-brass/30 rounded-lg px-4 py-2.5 text-sm text-ink outline-none text-right resize-none"
                  />
                </div>
              </template>

              <div
                v-if="infoMsg"
                class="text-xs text-brass border-r-2 border-brass pr-3 py-1 text-right font-medium"
              >
                {{ infoMsg }}
              </div>

              <div
                v-if="errorMsg"
                class="text-xs text-destructive bg-destructive/10 border border-destructive/25 p-3 rounded-lg text-right font-medium"
              >
                {{ errorMsg }}
              </div>

              <BaseButton
                type="submit"
                size="lg"
                :disabled="isSubmitting"
                class="w-full h-11 text-xs sm:text-sm font-bold"
              >
                <template v-if="isSubmitting">
                  <Loader2 class="w-4 h-4 animate-spin" />
                  <span>{{ authCopy.processingText }}</span>
                </template>
                <template v-else>
                  <span>{{ mode === 'login' ? authCopy.loginCta : authCopy.registerCta }}</span>
                  <ArrowRight class="w-4 h-4 rotate-180 mr-1" />
                </template>
              </BaseButton>
            </form>

            <form
              v-else
              key="otp"
              class="space-y-5"
              @submit.prevent="handleOtpVerify"
            >
              <div class="border-y border-hairline py-3 text-xs text-ink-muted">
                {{ authCopy.otpNoticePrefix }}
                <span class="text-brass font-bold tabular-nums mr-1" dir="ltr">
                  {{ toPersianDigits(phone) }}
                </span>
              </div>

              <div class="space-y-2 text-right">
                <label class="text-xs font-semibold text-ink-soft inline-flex items-center gap-1.5">
                  <MessageSquare class="w-3.5 h-3.5 text-ink-muted" />
                  {{ authCopy.otpLabel }} <span class="text-destructive">*</span>
                </label>
                <BaseOtpInput
                  v-model="otp"
                  :disabled="isSubmitting"
                  :has-error="Boolean(errorMsg)"
                />
              </div>

              <div class="text-center">
                <span v-if="otpTimer > 0" class="text-xs text-ink-muted">
                  امکان ارسال مجدد کد در:
                  <span class="text-ink-soft font-semibold tabular-nums">
                    {{ toPersianDigits(formatOtpTimer(otpTimer)) }}
                  </span>
                </span>
                <button
                  v-else
                  type="button"
                  :disabled="isSubmitting"
                  class="text-xs text-brass hover:text-brass-hover font-semibold hover:underline cursor-pointer"
                  @click="handleResendOtp"
                >
                  ارسال مجدد کد تایید
                </button>
              </div>

              <div
                v-if="errorMsg"
                class="text-xs text-destructive bg-destructive/10 border border-destructive/25 p-3 rounded-lg text-right font-medium"
              >
                {{ errorMsg }}
              </div>

              <div class="flex gap-2">
                <BaseButton
                  type="button"
                  variant="ghost"
                  size="default"
                  :disabled="isSubmitting"
                  @click="
                    errorMsg = null;
                    otp = '';
                    step = 'phone_or_details';
                  "
                >
                  {{ authCopy.fixDetailsButton }}
                </BaseButton>
                <BaseButton
                  type="submit"
                  size="default"
                  :disabled="isSubmitting"
                  class="flex-1 h-11 text-xs font-bold"
                >
                  <template v-if="isSubmitting">
                    <Loader2 class="w-4 h-4 animate-spin" />
                    <span>{{ authCopy.verifyingText }}</span>
                  </template>
                  <template v-else>
                    <span>{{ authCopy.loginFinalCta }}</span>
                  </template>
                </BaseButton>
              </div>
            </form>
          </Transition>
        </div>
      </div>
    </SectionErrorBoundary>
  </div>
</template>
