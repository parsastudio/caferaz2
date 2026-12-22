<script setup lang="ts">
import {
  Plus,
  HelpCircle,
  Loader2,
  Trash2,
  Check,
  AlertCircle,
  RotateCcw,
} from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

const toast = useToast();
const { faqs: globalFaqs } = useSiteData();

const { data, status, error, refresh } = await useFetch<{
  faqs: FaqItem[];
}>('/api/admin/faqs', {
  key: 'admin-faqs-list',
  default: () => ({ faqs: [] }),
});

const faqs = computed({
  get: () => data.value.faqs,
  set: (next) => {
    data.value.faqs = next;
  },
});
const draftQuestions = ref<Record<string, string>>({});
const draftAnswers = ref<Record<string, string>>({});

watch(
  faqs,
  (list) => {
    for (const f of list) {
      if (draftQuestions.value[f.id] === undefined) {
        draftQuestions.value[f.id] = f.question;
      }
      if (draftAnswers.value[f.id] === undefined) {
        draftAnswers.value[f.id] = f.answer;
      }
    }
  },
  { immediate: true },
);

const newQuestion = ref('');
const newAnswer = ref('');
const isCreating = ref(false);
const savingId = ref<string | null>(null);
const deletingId = ref<string | null>(null);
const confirmDeleteId = ref<string | null>(null);

function isFaqDirty(faq: FaqItem): boolean {
  const q = (draftQuestions.value[faq.id] ?? faq.question).trim();
  const a = (draftAnswers.value[faq.id] ?? faq.answer).trim();
  return q !== faq.question || a !== faq.answer;
}

function revertFaq(faq: FaqItem) {
  draftQuestions.value[faq.id] = faq.question;
  draftAnswers.value[faq.id] = faq.answer;
}

async function handleCreateFaq() {
  if (isCreating.value) return;
  if (!newQuestion.value.trim() || !newAnswer.value.trim()) {
    toast.error('لطفاً هم صورت سوال و هم متن پاسخ را وارد نمایید.');
    return;
  }

  isCreating.value = true;
  try {
    const res = await $fetch<{
      success: boolean;
      message: string;
      faq: FaqItem;
    }>('/api/admin/faqs', {
      method: 'POST',
      body: {
        question: newQuestion.value.trim(),
        answer: newAnswer.value.trim(),
      },
    });

    faqs.value = [...faqs.value, res.faq];
    globalFaqs.value = faqs.value;
    draftQuestions.value[res.faq.id] = res.faq.question;
    draftAnswers.value[res.faq.id] = res.faq.answer;
    newQuestion.value = '';
    newAnswer.value = '';
    toast.success(res.message || 'سوال جدید افزوده شد.');
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در افزودن سوال.'));
  } finally {
    isCreating.value = false;
  }
}

async function handleUpdateFaq(faq: FaqItem) {
  if (savingId.value || !isFaqDirty(faq)) return;

  const q = (draftQuestions.value[faq.id] ?? faq.question).trim();
  const a = (draftAnswers.value[faq.id] ?? faq.answer).trim();
  if (!q || !a) return;

  savingId.value = faq.id;
  try {
    const res = await $fetch<{
      success: boolean;
      message: string;
      faq: FaqItem;
    }>(`/api/admin/faqs/${faq.id}`, {
      method: 'PUT',
      body: { question: q, answer: a },
    });

    faqs.value = faqs.value.map((item) =>
      item.id === faq.id ? res.faq : item,
    );
    globalFaqs.value = faqs.value;
    draftQuestions.value[faq.id] = res.faq.question;
    draftAnswers.value[faq.id] = res.faq.answer;
    toast.success(res.message || 'تغییرات ذخیره شد.');
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در ویرایش سوال.'));
  } finally {
    savingId.value = null;
  }
}

function promptDeleteFaq(id: string) {
  if (deletingId.value) return;
  confirmDeleteId.value = id;
}

async function executeDeleteFaq() {
  const id = confirmDeleteId.value;
  if (!id || deletingId.value) return;

  deletingId.value = id;
  try {
    const res = await $fetch<{ success: boolean; message: string }>(
      `/api/admin/faqs/${id}`,
      {
        method: 'DELETE',
      },
    );

    faqs.value = faqs.value.filter((item) => item.id !== id);
    globalFaqs.value = faqs.value;
    const { [id]: _removedQ, ...remainingQuestions } = draftQuestions.value;
    const { [id]: _removedA, ...remainingAnswers } = draftAnswers.value;
    draftQuestions.value = remainingQuestions;
    draftAnswers.value = remainingAnswers;
    toast.success(res.message || 'سوال متداول حذف شد.');
    confirmDeleteId.value = null;
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در حذف سوال.'));
  } finally {
    deletingId.value = null;
  }
}
</script>

<template>
  <div class="space-y-8 text-right max-w-4xl" dir="rtl">
    <div>
      <h1 class="text-2xl font-black text-stone-100">مدیریت سوالات متداول</h1>
      <p class="text-xs text-stone-400 mt-1">
        پرسش‌ها و پاسخ‌هایی که در انتهای صفحه اصلی نمایش داده می‌شوند را مدیریت
        کنید.
      </p>
    </div>

    <div v-if="status === 'pending' && faqs.length === 0" class="space-y-4">
      <BaseSkeleton class="h-52 w-full rounded-3xl" />
      <BaseSkeleton v-for="i in 3" :key="i" class="h-40 w-full rounded-2xl" />
    </div>

    <div
      v-else-if="error && faqs.length === 0"
      class="bg-stone-900/40 border border-stone-800 rounded-2xl p-8 text-center space-y-4"
    >
      <AlertCircle class="w-8 h-8 text-red-400 mx-auto" />
      <p class="text-xs font-bold text-stone-300">
        خطا در دریافت سوالات متداول.
      </p>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
        تلاش مجدد
      </BaseButton>
    </div>

    <SectionErrorBoundary
      v-else
      fallback-message="خطایی در نمایش مدیریت سوالات متداول رخ داد."
    >
      <div class="space-y-6">
        <!-- فرم افزودن سریع سوال جدید -->
        <div
          class="bg-gold-500/5 border border-gold-500/20 p-5 sm:p-6 rounded-3xl space-y-4"
        >
          <div
            class="flex items-center gap-2.5 border-b border-gold-500/10 pb-3"
          >
            <div
              class="w-9 h-9 rounded-xl bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center"
            >
              <Plus class="w-5 h-5" />
            </div>
            <div>
              <h2 class="text-sm font-black text-stone-100">
                افزودن سریع سوال متداول جدید
              </h2>
              <p class="text-xs text-stone-400 mt-0.5">
                صورت سوال و پاسخ را در کادر زیر بنویسید و ثبت کنید.
              </p>
            </div>
          </div>

          <form class="space-y-3" @submit.prevent="handleCreateFaq">
            <input
              v-model="newQuestion"
              type="text"
              placeholder="صورت سوال جدید..."
              class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-4 py-3 text-xs sm:text-sm text-stone-100 outline-none font-bold text-right transition-all placeholder:text-stone-600"
            />

            <textarea
              v-model="newAnswer"
              rows="3"
              placeholder="متن کامل و دقیق پاسخ..."
              class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl p-3.5 text-xs sm:text-sm text-stone-100 outline-none resize-none leading-relaxed font-medium text-right transition-all placeholder:text-stone-600"
            />

            <div class="flex justify-end pt-1">
              <BaseButton
                type="submit"
                :disabled="
                  isCreating || !newQuestion.trim() || !newAnswer.trim()
                "
                class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-black px-6 py-2.5 rounded-xl text-xs flex items-center gap-1.5"
              >
                <template v-if="isCreating">
                  <Loader2 class="w-3.5 h-3.5 animate-spin" />
                  در حال ثبت...
                </template>
                <template v-else>
                  <Plus class="w-4 h-4" />
                  افزودن به لیست سوالات
                </template>
              </BaseButton>
            </div>
          </form>
        </div>

        <!-- لیست سوالات -->
        <div class="space-y-4">
          <div
            class="flex items-center justify-between bg-stone-900/30 border border-stone-800 p-4 sm:p-5 rounded-2xl"
          >
            <div class="flex items-center gap-2">
              <HelpCircle class="w-5 h-5 text-gold-500" />
              <h3 class="text-xs sm:text-sm font-black text-stone-200">
                لیست سوالات فعال سایت ({{ toPersianDigits(faqs.length) }} مورد)
              </h3>
            </div>
          </div>

          <div
            v-if="faqs.length === 0"
            class="text-center py-14 border border-dashed border-stone-850 bg-stone-900/10 rounded-2xl"
          >
            <p class="text-xs text-stone-400 font-bold">
              هنوز سوال متداولی تعریف نشده است.
            </p>
          </div>

          <div v-else class="space-y-3">
            <div
              v-for="(faq, idx) in faqs"
              :key="faq.id"
              :class="[
                'bg-stone-900/30 border p-5 rounded-2xl transition-all space-y-3.5',
                isFaqDirty(faq)
                  ? 'border-gold-500/40 bg-gold-500/5 shadow-lg shadow-gold-500/5'
                  : 'border-stone-850 hover:border-stone-800',
              ]"
            >
              <div
                class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-850/80 pb-2.5"
              >
                <div class="flex items-center gap-2">
                  <span
                    class="w-6 h-6 rounded-lg bg-gold-500/10 border border-gold-500/20 text-gold-400 flex items-center justify-center text-xs font-black font-sans"
                  >
                    {{ toPersianDigits(idx + 1) }}
                  </span>
                  <span class="text-xs text-stone-400 font-bold">
                    سوال متداول
                  </span>
                  <span
                    v-if="isFaqDirty(faq)"
                    class="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full font-bold animate-pulse"
                  >
                    تغییر ذخیره‌نشده
                  </span>
                </div>

                <div class="flex items-center gap-2 self-end sm:self-auto">
                  <BaseButton
                    v-if="isFaqDirty(faq)"
                    size="sm"
                    variant="ghost"
                    class="h-8 px-2.5 text-xs text-stone-400 hover:text-stone-100 rounded-lg"
                    @click="revertFaq(faq)"
                  >
                    <RotateCcw class="w-3.5 h-3.5" />
                  </BaseButton>
                  <BaseButton
                    size="sm"
                    :disabled="savingId === faq.id || !isFaqDirty(faq)"
                    :class="[
                      'h-8 px-3 text-xs font-black rounded-lg flex items-center gap-1',
                      isFaqDirty(faq)
                        ? 'bg-gold-500 hover:bg-gold-600 text-stone-950'
                        : 'bg-stone-800 text-stone-500 opacity-50',
                    ]"
                    @click="handleUpdateFaq(faq)"
                  >
                    <template v-if="savingId === faq.id">
                      <Loader2 class="w-3.5 h-3.5 animate-spin" />
                      در حال ذخیره...
                    </template>
                    <template v-else>
                      <Check class="w-3.5 h-3.5" />
                      ذخیره تغییر
                    </template>
                  </BaseButton>

                  <BaseButton
                    size="sm"
                    variant="ghost"
                    :disabled="deletingId === faq.id"
                    class="h-8 px-2.5 text-xs text-stone-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg"
                    title="حذف این سوال"
                    @click="promptDeleteFaq(faq.id)"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                  </BaseButton>
                </div>
              </div>

              <div class="space-y-2">
                <input
                  v-model="draftQuestions[faq.id]"
                  type="text"
                  placeholder="صورت سوال..."
                  class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-stone-100 outline-none font-bold text-right transition-all"
                />

                <textarea
                  v-model="draftAnswers[faq.id]"
                  rows="3"
                  placeholder="پاسخ سوال..."
                  class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl p-3 text-xs sm:text-sm text-stone-200 outline-none resize-none leading-relaxed font-medium text-right transition-all"
                />
              </div>
            </div>
          </div>
        </div>

        <BaseConfirmModal
          :open="Boolean(confirmDeleteId)"
          title="حذف سوال متداول"
          description="آیا از حذف این سوال متداول اطمینان دارید؟"
          :is-loading="Boolean(deletingId)"
          @update:open="(val) => !val && (confirmDeleteId = null)"
          @confirm="executeDeleteFaq"
        />
      </div>
    </SectionErrorBoundary>
  </div>
</template>
