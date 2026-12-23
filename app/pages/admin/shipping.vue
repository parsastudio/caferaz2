<script setup lang="ts">
import { Loader2, Check, AlertCircle, RotateCcw } from 'lucide-vue-next';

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

const freeShippingEnabled = ref<boolean>(DEFAULT_FREE_SHIPPING_ENABLED);
const freeShippingMinAmount = ref<number>(DEFAULT_FREE_SHIPPING_MIN_AMOUNT);
const isSubmitting = ref(false);

watch(
  () => data.value?.shipping,
  (shipping) => {
    if (shipping) {
      freeShippingEnabled.value = shipping.freeShippingEnabled;
      freeShippingMinAmount.value = shipping.freeShippingMinAmount;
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
    freeShippingEnabled: freeShippingEnabled.value,
    freeShippingMinAmount: freeShippingMinAmount.value,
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
    toast.success(res.message || 'تنظیمات ارسال ذخیره شد.');
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در ذخیره تنظیمات ارسال.'));
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="max-w-2xl space-y-6 text-right" dir="rtl">
    <div>
      <h1 class="text-2xl font-black text-ink">تنظیمات ارسال</h1>
      <p class="text-xs text-ink-muted mt-1 leading-6">
        برای تهران و سایر شهرها ارسال به‌صورت «{{ POSTPAID_SHIPPING_LABEL }}» است؛ می‌توانید یک حداقل مبلغ سفارش برای رایگان شدن ارسال تعریف کنید.
      </p>
    </div>

    <BaseSkeleton v-if="status === 'pending' && !data" class="h-64 rounded-xl" />

    <div
      v-else-if="error && !data"
      class="border-y border-hairline py-10 text-center space-y-4"
    >
      <AlertCircle class="w-7 h-7 text-destructive mx-auto" :stroke-width="1.5" />
      <p class="text-xs font-bold text-ink-soft">خطا در دریافت تنظیمات ارسال.</p>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1" />
        تلاش مجدد
      </BaseButton>
    </div>

    <SectionErrorBoundary
      v-else
      fallback-message="خطایی در نمایش فرم تنظیمات ارسال رخ داد."
    >
      <form
        class="bg-surface border border-hairline rounded-xl p-6 space-y-6"
        @submit.prevent="handleSubmit"
      >
        <div class="flex items-start justify-between gap-4 border-b border-hairline pb-5">
          <div class="space-y-1">
            <label for="free-shipping-toggle" class="text-sm font-bold text-ink block cursor-pointer">
              فعال‌سازی ارسال رایگان بالای مبلغ مشخص
            </label>
            <p class="text-xs text-ink-muted leading-6">
              در صورت خاموش بودن، همه سفارش‌ها (تهران و شهرستان) با برچسب «{{ POSTPAID_SHIPPING_LABEL }}» ثبت می‌شوند و مبلغی به فاکتور اضافه نمی‌شود.
            </p>
          </div>

          <button
            id="free-shipping-toggle"
            type="button"
            role="switch"
            :aria-checked="freeShippingEnabled"
            :class="[
              'shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer',
              freeShippingEnabled
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : 'bg-surface-sunken text-ink-muted border-hairline-strong hover:text-ink',
            ]"
            @click="freeShippingEnabled = !freeShippingEnabled"
          >
            {{ freeShippingEnabled ? 'فعال' : 'غیرفعال' }}
          </button>
        </div>

        <div class="space-y-2">
          <label for="free-shipping-min" class="text-xs font-bold text-ink-soft block">
            حداقل مبلغ سبد پس از تخفیف برای ارسال رایگان (تومان)
          </label>
          <input
            id="free-shipping-min"
            type="text"
            inputmode="numeric"
            :disabled="!freeShippingEnabled"
            :value="formatPersianNumber(freeShippingMinAmount)"
            class="w-full bg-surface-sunken border border-hairline-strong focus:border-brass focus:ring-1 focus:ring-brass/30 rounded-lg px-4 py-3 text-base text-ink outline-none font-bold text-center tabular-nums disabled:opacity-40"
            @input="freeShippingMinAmount = parseNumberInput($event)"
          />
          <p class="text-[11px] text-ink-muted leading-6">
            سفارش‌های پایین‌تر از این مبلغ به‌صورت «{{ POSTPAID_SHIPPING_LABEL }}» ثبت می‌شوند و سفارش‌های مساوی یا بالاتر از آن «رایگان» خواهند بود.
          </p>
        </div>

        <BaseButton
          type="submit"
          size="lg"
          :disabled="isSubmitting"
          class="w-full h-11 text-xs font-bold"
        >
          <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin ml-1" />
          <Check v-else class="w-4 h-4 ml-1" />
          ذخیره تنظیمات ارسال
        </BaseButton>
      </form>
    </SectionErrorBoundary>
  </div>
</template>
