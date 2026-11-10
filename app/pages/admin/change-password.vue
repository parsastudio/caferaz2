<script setup lang="ts">
import { Loader2, Check, RotateCcw } from 'lucide-vue-next';
import { extractErrorMessage } from '~/core/normalizers';

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

const toast = useToast();

const oldPass = ref('');
const newPass = ref('');
const confirmPass = ref('');
const isSubmitting = ref(false);

async function handleSubmit() {
  if (isSubmitting.value) return;

  if (!oldPass.value || !newPass.value || !confirmPass.value) {
    toast.error('لطفاً تمامی فیلدها را تکمیل کنید.');
    return;
  }

  if (newPass.value.length < 6) {
    toast.error('رمز عبور جدید باید حداقل ۶ کاراکتر باشد.');
    return;
  }

  if (newPass.value !== confirmPass.value) {
    toast.error('رمز عبور جدید با تاییدیه آن مطابقت ندارد.');
    return;
  }

  isSubmitting.value = true;
  try {
    const res = await $fetch<{ success: boolean; message: string }>(
      '/api/admin/auth/change-password',
      {
        method: 'POST',
        body: {
          oldPass: oldPass.value,
          newPass: newPass.value,
        },
      },
    );

    toast.success(res.message || 'تغییر رمز عبور با موفقیت انجام شد.');
    oldPass.value = '';
    newPass.value = '';
    confirmPass.value = '';
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در تغییر رمز عبور.'));
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="space-y-8 text-right max-w-xl" dir="rtl">
    <div>
      <h1 class="text-2xl font-black text-stone-100">
        تغییر رمز عبور مدیریت
      </h1>
      <p class="text-xs text-stone-400 mt-1">
        به‌روزرسانی کلید امنیتی دسترسی به پنل مدیریت کافه راز
      </p>
    </div>

    <NuxtErrorBoundary>
      <div class="bg-stone-900/30 border border-stone-800 p-6 rounded-2xl">
      <form class="space-y-5" @submit.prevent="handleSubmit">
        <div class="space-y-2">
          <label class="text-xs font-bold text-stone-300 block">
            رمز عبور فعلی:
          </label>
          <input
            v-model="oldPass"
            type="password"
            dir="ltr"
            :disabled="isSubmitting"
            class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-4 py-3 text-sm text-stone-100 outline-none transition-all text-left font-sans"
          />
        </div>

        <div class="space-y-2">
          <label class="text-xs font-bold text-stone-300 block">
            رمز عبور جدید:
          </label>
          <input
            v-model="newPass"
            type="password"
            dir="ltr"
            :disabled="isSubmitting"
            class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-4 py-3 text-sm text-stone-100 outline-none transition-all text-left font-sans"
          />
        </div>

        <div class="space-y-2">
          <label class="text-xs font-bold text-stone-300 block">
            تکرار رمز عبور جدید:
          </label>
          <input
            v-model="confirmPass"
            type="password"
            dir="ltr"
            :disabled="isSubmitting"
            class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-4 py-3 text-sm text-stone-100 outline-none transition-all text-left font-sans"
          />
        </div>

        <div class="pt-4">
          <BaseButton
            type="submit"
            :disabled="isSubmitting"
            class="w-full bg-gold-500 hover:bg-gold-600 text-stone-950 font-black py-6 rounded-xl text-xs flex items-center justify-center gap-2"
          >
            <template v-if="isSubmitting">
              <Loader2 class="w-4 h-4 animate-spin" />
              در حال ذخیره‌سازی...
            </template>
            <template v-else>
              <Check class="w-4 h-4" />
              تغییر رمز عبور
            </template>
          </BaseButton>
        </div>
      </form>
    </div>

      <div class="bg-stone-950/40 p-4 border border-stone-850 rounded-xl">
        <p class="text-[11px] text-stone-400 leading-relaxed">
          🔐 لطفاً رمز عبور جدید خود را در جای امنی یادداشت فرمایید. پس از تغییر
          رمز عبور، برای بررسی‌های بعدی اعتبار ورود شما با کلید امنیتی جدید تطبیق
          داده خواهد شد.
        </p>
      </div>

      <template #error="{ clearError }">
        <div
          class="bg-stone-900/30 border border-stone-850 rounded-2xl p-6 text-center space-y-3"
        >
          <p class="text-xs font-bold text-stone-300">
            خطایی در نمایش فرم تغییر رمز رخ داد.
          </p>
          <BaseButton size="sm" variant="outline" @click="clearError()">
            <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
            تلاش مجدد
          </BaseButton>
        </div>
      </template>
    </NuxtErrorBoundary>
  </div>
</template>
