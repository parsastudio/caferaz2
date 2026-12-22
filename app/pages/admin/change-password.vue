<script setup lang="ts">
import { Loader2, Check, Eye, EyeOff } from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

const toast = useToast();

const oldPass = ref('');
const newPass = ref('');
const confirmPass = ref('');
const showPasswords = ref(false);
const isSubmitting = ref(false);

async function handleSubmit() {
  if (isSubmitting.value) return;

  if (!confirmPass.value) {
    toast.error('لطفاً تکرار رمز عبور جدید را وارد کنید.');
    return;
  }

  const parsed = UpdateAdminPasswordInputSchema.safeParse({
    oldPass: oldPass.value,
    newPass: newPass.value,
  });
  if (!parsed.success) {
    toast.error(parsed.error.issues[0]?.message || 'اطلاعات رمز عبور نامعتبر است.');
    return;
  }

  if (parsed.data.newPass !== confirmPass.value) {
    toast.error('رمز عبور جدید با تاییدیه آن مطابقت ندارد.');
    return;
  }

  isSubmitting.value = true;
  try {
    const res = await $fetch<{ success: boolean; message: string }>(
      '/api/admin/auth/change-password',
      {
        method: 'POST',
        body: parsed.data,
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

    <SectionErrorBoundary
      fallback-message="خطایی در نمایش فرم تغییر رمز رخ داد."
    >
      <div class="bg-stone-900/30 border border-stone-800 p-6 rounded-2xl">
      <form class="space-y-5" @submit.prevent="handleSubmit">
        <div class="flex justify-end">
          <button
            type="button"
            class="text-[11px] text-stone-400 hover:text-gold-400 flex items-center gap-1 cursor-pointer"
            @click="showPasswords = !showPasswords"
          >
            <EyeOff v-if="showPasswords" class="w-3.5 h-3.5" />
            <Eye v-else class="w-3.5 h-3.5" />
            <span>{{ showPasswords ? 'مخفی کردن رمزها' : 'نمایش رمزها' }}</span>
          </button>
        </div>

        <div class="space-y-2">
          <label for="admin-old-pass" class="text-xs font-bold text-stone-300 block">
            رمز عبور فعلی:
          </label>
          <input
            id="admin-old-pass"
            v-model="oldPass"
            :type="showPasswords ? 'text' : 'password'"
            autocomplete="current-password"
            dir="ltr"
            :disabled="isSubmitting"
            class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-4 py-3 text-sm text-stone-100 outline-none transition-all text-left font-sans"
          />
        </div>

        <div class="space-y-2">
          <label for="admin-new-pass" class="text-xs font-bold text-stone-300 block">
            رمز عبور جدید:
          </label>
          <input
            id="admin-new-pass"
            v-model="newPass"
            :type="showPasswords ? 'text' : 'password'"
            autocomplete="new-password"
            dir="ltr"
            :disabled="isSubmitting"
            class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-4 py-3 text-sm text-stone-100 outline-none transition-all text-left font-sans"
          />
        </div>

        <div class="space-y-2">
          <label for="admin-confirm-pass" class="text-xs font-bold text-stone-300 block">
            تکرار رمز عبور جدید:
          </label>
          <input
            id="admin-confirm-pass"
            v-model="confirmPass"
            :type="showPasswords ? 'text' : 'password'"
            autocomplete="new-password"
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
    </SectionErrorBoundary>
  </div>
</template>
