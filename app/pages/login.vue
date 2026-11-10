<script setup lang="ts">
import {
  Smartphone,
  ArrowRight,
  Loader2,
  MessageSquare,
  User,
  MapPin,
  Coffee,
  RotateCcw,
} from 'lucide-vue-next';
import {
  extractErrorMessage,
  isValidIranianPhone,
  normalizePhone,
  toPersianDigits,
} from '~/core/normalizers';
import type {
  CheckPhoneResponse,
  GlobalStatusBarData,
} from '~/domain/auth.schema';

const { siteContent } = useSiteData();
const { setAuthStatus } = useAuthState();

const authCopy = computed(() => siteContent.value.auth);

const mode = ref<'login' | 'register'>('login');
const step = ref<'phone_or_details' | 'otp'>('phone_or_details');

const phone = ref('');
const name = ref('');
const address = ref('');
const otp = ref('');
const honeypot = ref('');
const formToken = ref('');
const formTokenIssuedAt = ref(0);
const errorMsg = ref<string | null>(null);
const isSubmitting = ref(false);

const { data: tokenData } = await useFetch<{ token: string }>(
  '/api/auth/form-token',
  {
    key: 'login-form-token',
  },
);

if (tokenData.value?.token) {
  formToken.value = tokenData.value.token;
  formTokenIssuedAt.value = Date.now();
}

async function ensureToken(forceRefresh = false): Promise<string> {
  const now = Date.now();
  const isFresh =
    formToken.value &&
    formTokenIssuedAt.value > 0 &&
    now - formTokenIssuedAt.value < 8 * 60 * 1000;

  if (!forceRefresh && isFresh) {
    return formToken.value;
  }
  try {
    const res = await $fetch<{ token: string }>('/api/auth/form-token');
    formToken.value = res.token;
    formTokenIssuedAt.value = Date.now();
    return res.token;
  } catch {
    return '';
  }
}

function handlePhoneInput(event: Event) {
  const target = event.target as HTMLInputElement;
  phone.value = normalizePhone(target.value);
}

async function handlePhoneSubmit() {
  if (isSubmitting.value) return;
  errorMsg.value = null;

  const cleanPhone = normalizePhone(phone.value);
  phone.value = cleanPhone;

  if (!isValidIranianPhone(cleanPhone)) {
    errorMsg.value =
      'لطفاً یک شماره موبایل معتبر (مانند ۰۹۱۲۳۴۵۶۷۸۹) وارد کنید.';
    return;
  }

  if (
    mode.value === 'register' &&
    (name.value.trim().length < 2 || address.value.trim().length < 5)
  ) {
    errorMsg.value = 'لطفاً نام و آدرس تحویل را به صورت کامل وارد کنید.';
    return;
  }

  isSubmitting.value = true;
  try {
    const checkRes = await $fetch<CheckPhoneResponse>('/api/auth/check-phone', {
      method: 'POST',
      body: { phone: cleanPhone },
    });

    if (mode.value === 'login' && !checkRes.registered) {
      mode.value = 'register';
      errorMsg.value = authCopy.value.unregisteredHint;
      return;
    }

    if (mode.value === 'register' && checkRes.registered) {
      mode.value = 'login';
      errorMsg.value = authCopy.value.registeredHint;
      return;
    }

    const activeToken = await ensureToken();
    await $fetch('/api/auth/send-otp', {
      method: 'POST',
      body: {
        phone: cleanPhone,
        honeypot: honeypot.value,
        formToken: activeToken,
      },
    });

    otp.value = '';
    step.value = 'otp';
  } catch (err) {
    errorMsg.value = extractErrorMessage(
      err,
      'خطا در ارسال کد تایید پیامکی.',
    );
    void ensureToken(true);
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
    class="min-h-[82vh] bg-stone-950 flex flex-col justify-center items-center p-4 relative overflow-hidden"
    dir="rtl"
  >
    <div
      class="absolute top-0 left-1/4 w-96 h-96 bg-gold-500/5 rounded-full blur-3xl pointer-events-none"
    />
    <div
      class="absolute bottom-0 right-1/4 w-96 h-96 bg-gold-500/5 rounded-full blur-3xl pointer-events-none"
    />

    <NuxtErrorBoundary>
      <div
        class="w-full max-w-md md:max-w-lg bg-stone-900/40 border border-stone-800/80 rounded-3xl p-7 sm:p-8 backdrop-blur-md relative z-10 space-y-6"
      >
      <div class="text-center space-y-3">
        <div
          class="w-14 h-14 rounded-2xl bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center mx-auto"
        >
          <Coffee class="w-7 h-7" :stroke-width="1.5" />
        </div>
        <div class="space-y-1">
          <h1 class="text-xl font-black text-stone-100">
            {{ authCopy.loginTitle }}
          </h1>
          <p class="text-[11px] text-stone-400">
            {{ authCopy.loginSubtitle }}
          </p>
        </div>
      </div>

      <Transition name="fade" mode="out-in">
        <form
          v-if="step === 'phone_or_details'"
          :key="mode"
          class="space-y-4"
          @submit.prevent="handlePhoneSubmit"
        >
          <div class="flex bg-stone-950 p-1 rounded-xl border border-stone-855">
            <button
              type="button"
              :class="[
                'flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer',
                mode === 'login'
                  ? 'bg-gold-500 text-stone-950'
                  : 'text-stone-400 hover:text-stone-200',
              ]"
              @click="
                errorMsg = null;
                mode = 'login';
              "
            >
              {{ authCopy.loginTab }}
            </button>
            <button
              type="button"
              :class="[
                'flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer',
                mode === 'register'
                  ? 'bg-gold-500 text-stone-950'
                  : 'text-stone-400 hover:text-stone-200',
              ]"
              @click="
                errorMsg = null;
                mode = 'register';
              "
            >
              {{ authCopy.registerTab }}
            </button>
          </div>

          <div
            style="position: absolute; opacity: 0; top: 0; left: -9999px; height: 0; width: 0; overflow: hidden"
            aria-hidden="true"
          >
            <input
              v-model="honeypot"
              type="text"
              name="company_website_url"
              tabindex="-1"
              autocomplete="off"
            />
          </div>

          <div class="space-y-1.5 text-right">
            <label
              class="text-xs font-bold text-stone-300 flex items-center gap-1.5"
            >
              <Smartphone class="w-3.5 h-3.5 text-stone-500" />
              {{ authCopy.phoneLabel }} <span class="text-red-500">*</span>
            </label>
            <input
              type="tel"
              dir="ltr"
              required
              :value="phone"
              :disabled="isSubmitting"
              :placeholder="authCopy.phonePlaceholder"
              class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-4 py-3 text-sm text-stone-100 outline-none text-left font-sans"
              @input="handlePhoneInput"
            />
          </div>

          <template v-if="mode === 'register'">
            <div class="space-y-1.5 text-right">
              <label
                class="text-xs font-bold text-stone-300 flex items-center gap-1.5"
              >
                <User class="w-3.5 h-3.5 text-stone-500" />
                {{ authCopy.nameLabel }} <span class="text-red-500">*</span>
              </label>
              <input
                v-model="name"
                type="text"
                required
                :disabled="isSubmitting"
                :placeholder="authCopy.namePlaceholder"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-4 py-3 text-sm text-stone-100 outline-none text-right"
              />
            </div>

            <div class="space-y-1.5 text-right">
              <label
                class="text-xs font-bold text-stone-300 flex items-center gap-1.5"
              >
                <MapPin class="w-3.5 h-3.5 text-stone-500" />
                {{ authCopy.addressLabel }} <span class="text-red-500">*</span>
              </label>
              <textarea
                v-model="address"
                rows="2"
                required
                :disabled="isSubmitting"
                :placeholder="authCopy.addressPlaceholder"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-4 py-3 text-sm text-stone-100 outline-none text-right resize-none"
              />
            </div>
          </template>

          <div
            v-if="errorMsg"
            class="text-xs text-red-400 bg-red-500/10 border border-red-500/20 p-3.5 rounded-xl text-right font-bold"
          >
            {{ errorMsg }}
          </div>

          <BaseButton
            type="submit"
            :disabled="isSubmitting"
            class="w-full py-6 text-xs font-black rounded-xl bg-gold-500 hover:bg-gold-600 text-stone-950 flex items-center justify-center gap-1.5"
          >
            <template v-if="isSubmitting">
              <Loader2 class="w-4 h-4 animate-spin" />
              {{ authCopy.processingText }}
            </template>
            <template v-else>
              {{ mode === 'login' ? authCopy.loginCta : authCopy.registerCta }}
              <ArrowRight class="w-4 h-4 rotate-180" />
            </template>
          </BaseButton>
        </form>

        <form
          v-else
          key="otp"
          class="space-y-4"
          @submit.prevent="handleOtpVerify"
        >
          <div
            class="text-center bg-stone-950/40 p-3 border border-stone-850 rounded-xl"
          >
            <p class="text-[11px] text-stone-400 leading-relaxed">
              {{ authCopy.otpNoticePrefix }}
              <span class="text-gold-400 font-bold font-sans" dir="ltr">
                {{ toPersianDigits(phone) }}
              </span>
            </p>
          </div>

          <div class="space-y-1.5 text-right">
            <label
              class="text-xs font-bold text-stone-300 flex items-center gap-1.5"
            >
              <MessageSquare class="w-3.5 h-3.5 text-stone-500" />
              {{ authCopy.otpLabel }} <span class="text-red-500">*</span>
            </label>
            <BaseOtpInput
              v-model="otp"
              :disabled="isSubmitting"
              :has-error="Boolean(errorMsg)"
            />
          </div>

          <div
            v-if="errorMsg"
            class="text-xs text-red-400 bg-red-500/10 border border-red-500/20 p-3 rounded-xl text-right font-bold"
          >
            {{ errorMsg }}
          </div>

          <div class="flex gap-2">
            <BaseButton
              type="button"
              variant="ghost"
              :disabled="isSubmitting"
              class="text-stone-400 hover:text-stone-200 text-xs"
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
              :disabled="isSubmitting"
              class="flex-1 py-6 text-xs font-black rounded-xl bg-gold-500 hover:bg-gold-600 text-stone-950 flex items-center justify-center gap-1.5"
            >
              <template v-if="isSubmitting">
                <Loader2 class="w-4 h-4 animate-spin" />
                {{ authCopy.verifyingText }}
              </template>
              <template v-else>
                {{ authCopy.loginFinalCta }}
              </template>
            </BaseButton>
          </div>
        </form>
      </Transition>
      </div>

      <template #error="{ clearError }">
        <div
          class="w-full max-w-md bg-stone-900/40 border border-stone-800 rounded-3xl p-8 text-center space-y-4 relative z-10"
        >
          <p class="text-xs font-bold text-stone-300">
            {{ siteContent.error.widgetErrorDefault }}
          </p>
          <BaseButton size="sm" variant="outline" @click="clearError()">
            <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
            {{ siteContent.error.widgetErrorRetry }}
          </BaseButton>
        </div>
      </template>
    </NuxtErrorBoundary>
  </div>
</template>
