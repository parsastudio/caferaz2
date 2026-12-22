<script setup lang="ts">
import { Truck, Loader2, Check, AlertCircle, RotateCcw } from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

const toast = useToast();

const { data, status, error, refresh } = await useFetch<{
  shipping: ShippingConfig;
}>('/api/admin/shipping', {
  key: 'admin-shipping-config',
});

const tehranDeliveryFee = ref<number>(DEFAULT_TEHRAN_DELIVERY_FEE);
const otherCitiesDeliveryFee = ref<number>(DEFAULT_OTHER_CITIES_DELIVERY_FEE);
const isSubmitting = ref(false);

watch(
  () => data.value?.shipping,
  (shipping) => {
    if (shipping) {
      tehranDeliveryFee.value = shipping.tehranDeliveryFee;
      otherCitiesDeliveryFee.value = shipping.otherCitiesDeliveryFee;
    }
  },
  { immediate: true },
);

function parseNumberInput(event: Event): number {
  const target = event.target as HTMLInputElement;
  const clean = sanitizeNumericString(target.value);
  return clean === '' ? 0 : parseInt(clean, 10);
}

async function handleSubmit() {
  if (isSubmitting.value) return;

  const parsed = ShippingConfigSchema.safeParse({
    tehranDeliveryFee: tehranDeliveryFee.value,
    otherCitiesDeliveryFee: otherCitiesDeliveryFee.value,
  });

  if (!parsed.success) {
    toast.error(parsed.error.issues[0]?.message || 'مقادیر نامعتبر است.');
    return;
  }

  isSubmitting.value = true;
  try {
    const res = await $fetch<{
      success: boolean;
      message: string;
      shipping: ShippingConfig;
    }>('/api/admin/shipping', {
      method: 'PUT',
      body: parsed.data,
    });

    if (data.value) {
      data.value.shipping = res.shipping;
    }
    toast.success(res.message || 'هزینه‌های ارسال ذخیره شد.');
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در ذخیره هزینه‌های ارسال.'));
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="max-w-2xl space-y-6 text-right" dir="rtl">
    <div>
      <h1 class="text-2xl font-black text-stone-100">تنظیمات هزینه ارسال</h1>
      <p class="text-xs text-stone-400 mt-1">
        تعیین تعرفه ثابت ارسال پیک داخل تهران و پست پیشتاز سایر شهرها برای کل سبد خرید
      </p>
    </div>

    <BaseSkeleton v-if="status === 'pending' && !data" class="h-72 rounded-3xl" />

    <div
      v-else-if="error && !data"
      class="bg-stone-900/40 border border-stone-800 rounded-2xl p-8 text-center space-y-4"
    >
      <AlertCircle class="w-8 h-8 text-red-400 mx-auto" />
      <p class="text-xs font-bold text-stone-300">خطا در دریافت تنظیمات ارسال.</p>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
        تلاش مجدد
      </BaseButton>
    </div>

    <SectionErrorBoundary
      v-else
      fallback-message="خطایی در نمایش فرم هزینه ارسال رخ داد."
    >
      <form
        class="bg-stone-900/35 border border-stone-800 rounded-3xl p-6 space-y-6"
        @submit.prevent="handleSubmit"
      >
        <div class="flex items-center gap-3 bg-gold-500/5 border border-gold-500/20 rounded-2xl p-4">
          <div class="w-10 h-10 rounded-xl bg-gold-500/10 text-gold-400 flex items-center justify-center shrink-0">
            <Truck class="w-5 h-5" />
          </div>
          <p class="text-xs text-stone-300 leading-relaxed">
            این مبالغ به‌صورت شفاف در مرحله تسویه حساب روی کل سبد خرید (ترکیبی از اسپرسو، قهوه فوری و پودریجات) محاسبه می‌شوند.
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="space-y-2">
            <label for="shipping-tehran" class="text-xs font-bold text-stone-300 block">
              هزینه ارسال داخل تهران (تومان):
            </label>
            <input
              id="shipping-tehran"
              type="text"
              inputmode="numeric"
              :value="formatPersianNumber(tehranDeliveryFee)"
              class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-2xl px-4 py-3 text-base text-gold-400 outline-none font-black text-center font-sans"
              @input="tehranDeliveryFee = parseNumberInput($event)"
            />
          </div>

          <div class="space-y-2">
            <label for="shipping-other" class="text-xs font-bold text-stone-300 block">
              هزینه ارسال سایر شهرها (تومان):
            </label>
            <input
              id="shipping-other"
              type="text"
              inputmode="numeric"
              :value="formatPersianNumber(otherCitiesDeliveryFee)"
              class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-2xl px-4 py-3 text-base text-gold-400 outline-none font-black text-center font-sans"
              @input="otherCitiesDeliveryFee = parseNumberInput($event)"
            />
          </div>
        </div>

        <BaseButton
          type="submit"
          :disabled="isSubmitting"
          class="w-full py-6 text-xs font-black rounded-2xl"
        >
          <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin ml-1.5" />
          <Check v-else class="w-4 h-4 ml-1.5" />
          ذخیره تعرفه‌های ارسال
        </BaseButton>
      </form>
    </SectionErrorBoundary>
  </div>
</template>
