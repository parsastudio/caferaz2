<script setup lang="ts">
import {
  Layers,
  Check,
  Loader2,
  RotateCcw,
  AlertCircle,
  Power,
} from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

const toast = useToast();
const { uploadingKey, uploadErrors, uploadImage } = useAdminUpload();

const { data, status, error, refresh } = await useFetch<{
  sections: StoreSectionDto[];
}>('/api/admin/sections', {
  key: 'admin-sections-list',
  default: () => ({ sections: [] }),
});

const sections = computed({
  get: () => data.value.sections,
  set: (next) => {
    data.value.sections = next;
  },
});

const drafts = ref<
  Record<
    string,
    {
      title: string;
      subtitle: string;
      description: string;
      coverImageUrl: string | null;
      isActive: boolean;
      sortOrder: number;
    }
  >
>({});
const savingId = ref<string | null>(null);

watch(
  sections,
  (list) => {
    for (const s of list) {
      if (!drafts.value[s.id]) {
        drafts.value[s.id] = {
          title: s.title,
          subtitle: s.subtitle,
          description: s.description,
          coverImageUrl: s.coverImageUrl,
          isActive: s.isActive,
          sortOrder: s.sortOrder,
        };
      }
    }
  },
  { immediate: true },
);

function isDirty(section: StoreSectionDto): boolean {
  const d = drafts.value[section.id];
  if (!d) return false;
  return (
    d.title.trim() !== section.title ||
    d.subtitle.trim() !== section.subtitle ||
    d.description.trim() !== section.description ||
    (d.coverImageUrl ?? null) !== (section.coverImageUrl ?? null) ||
    d.isActive !== section.isActive ||
    d.sortOrder !== section.sortOrder
  );
}

function revertSection(section: StoreSectionDto) {
  drafts.value[section.id] = {
    title: section.title,
    subtitle: section.subtitle,
    description: section.description,
    coverImageUrl: section.coverImageUrl,
    isActive: section.isActive,
    sortOrder: section.sortOrder,
  };
}

async function handleUploadCover(sectionId: string, file: File) {
  const url = await uploadImage(`section_${sectionId}`, file, 'section_cover');
  if (url && drafts.value[sectionId]) {
    drafts.value[sectionId]!.coverImageUrl = url;
  }
}

async function handleSaveSection(section: StoreSectionDto) {
  const draft = drafts.value[section.id];
  if (!draft || savingId.value) return;

  const parsed = UpdateStoreSectionInputSchema.safeParse({
    title: draft.title,
    subtitle: draft.subtitle,
    description: draft.description,
    coverImageUrl: draft.coverImageUrl,
    isActive: draft.isActive,
    sortOrder: Number(draft.sortOrder) || 0,
  });

  if (!parsed.success) {
    toast.error(parsed.error.issues[0]?.message || 'اطلاعات بخش نامعتبر است.');
    return;
  }

  savingId.value = section.id;
  try {
    const res = await $fetch<{
      success: boolean;
      message: string;
      section: StoreSectionDto;
    }>(`/api/admin/sections/${section.id}`, {
      method: 'PATCH',
      body: parsed.data,
    });

    sections.value = sections.value.map((s) =>
      s.id === section.id ? res.section : s,
    );
    revertSection(res.section);
    toast.success(res.message || 'اطلاعات بخش با موفقیت ذخیره شد.');
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در ذخیره اطلاعات بخش.'));
  } finally {
    savingId.value = null;
  }
}
</script>

<template>
  <div class="space-y-8 text-right max-w-5xl" dir="rtl">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-black text-stone-100">
          مدیریت بخش‌های فروشگاه
        </h1>
        <p class="text-xs text-stone-400 mt-1">
          مدیریت عنوان، توضیح، تصویر کاور اختصاصی و فعال یا غیرفعال بودن هر بخش
        </p>
      </div>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1" />
        بروزرسانی
      </BaseButton>
    </div>

    <div v-if="status === 'pending' && sections.length === 0" class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <BaseSkeleton v-for="i in 3" :key="i" class="h-96 rounded-3xl" />
    </div>

    <div
      v-else-if="error && sections.length === 0"
      class="bg-stone-900/40 border border-stone-800 rounded-2xl p-8 text-center space-y-4"
    >
      <AlertCircle class="w-8 h-8 text-red-400 mx-auto" />
      <p class="text-xs font-bold text-stone-300">خطا در دریافت بخش‌های فروشگاه.</p>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
        تلاش مجدد
      </BaseButton>
    </div>

    <SectionErrorBoundary
      v-else
      fallback-message="خطایی در نمایش مدیریت بخش‌ها رخ داد."
    >
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div
          v-for="section in sections"
          :key="section.id"
          :class="[
            'bg-stone-900/35 border rounded-3xl p-5 space-y-4 flex flex-col justify-between transition-all',
            isDirty(section)
              ? 'border-gold-500/45 shadow-lg shadow-gold-500/5'
              : 'border-stone-800',
          ]"
        >
          <div v-if="drafts[section.id]" class="space-y-4">
            <div class="flex items-center justify-between gap-2 border-b border-stone-850 pb-3">
              <div class="flex items-center gap-2">
                <div
                  class="w-9 h-9 rounded-xl bg-gold-500/10 border border-gold-500/20 text-gold-400 flex items-center justify-center shrink-0"
                >
                  <Layers class="w-4 h-4" />
                </div>
                <div>
                  <span class="text-xs font-black text-stone-100 block">
                    {{ section.title }}
                  </span>
                  <span class="text-[10px] text-stone-500 font-sans" dir="ltr">
                    /{{ section.slug === 'espresso' ? '' : section.slug }}
                  </span>
                </div>
              </div>

              <button
                type="button"
                :class="[
                  'px-3 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1 cursor-pointer transition-all',
                  drafts[section.id]!.isActive
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-stone-950 text-stone-400 border-stone-800 hover:text-stone-200',
                ]"
                @click="drafts[section.id]!.isActive = !drafts[section.id]!.isActive"
              >
                <Power class="w-3 h-3" />
                {{ drafts[section.id]!.isActive ? 'فعال' : 'غیرفعال' }}
              </button>
            </div>

            <p
              v-if="!drafts[section.id]!.isActive"
              class="text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2 font-bold leading-relaxed"
            >
              در صورت ذخیره در حالت غیرفعال، این بخش در منو، صفحه اصلی، مسیر مستقیم و ثبت سفارش مسدود خواهد شد.
            </p>

            <AdminImageUploader
              :image-url="drafts[section.id]!.coverImageUrl"
              aspect-class="aspect-[4/3]"
              recommendation="نسبت پیشنهادی ۴:۳ (مثلاً ۱۲۰۰×۹۰۰ پیکسل)"
              :is-uploading="uploadingKey === `section_${section.id}`"
              :error="uploadErrors[`section_${section.id}`]"
              @select-file="(file) => handleUploadCover(section.id, file)"
              @remove="drafts[section.id]!.coverImageUrl = null"
            />

            <div class="space-y-3">
              <div class="space-y-1">
                <label class="text-[11px] font-bold text-stone-400">عنوان بخش:</label>
                <input
                  v-model="drafts[section.id]!.title"
                  type="text"
                  class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-3.5 py-2 text-xs text-stone-100 outline-none font-bold"
                />
              </div>

              <div class="space-y-1">
                <label class="text-[11px] font-bold text-stone-400">زیرتیتر کوتاه:</label>
                <input
                  v-model="drafts[section.id]!.subtitle"
                  type="text"
                  class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-3.5 py-2 text-xs text-stone-100 outline-none"
                />
              </div>

              <div class="space-y-1">
                <label class="text-[11px] font-bold text-stone-400">توضیح بخش:</label>
                <textarea
                  v-model="drafts[section.id]!.description"
                  rows="3"
                  class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl p-3 text-xs text-stone-200 outline-none resize-none leading-relaxed"
                />
              </div>

              <div class="space-y-1">
                <label class="text-[11px] font-bold text-stone-400">ترتیب نمایش:</label>
                <input
                  v-model.number="drafts[section.id]!.sortOrder"
                  type="number"
                  min="0"
                  dir="ltr"
                  class="w-24 bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-3 py-1.5 text-xs text-stone-100 outline-none text-center font-sans"
                />
              </div>
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 pt-3 border-t border-stone-850">
            <BaseButton
              v-if="isDirty(section)"
              size="sm"
              variant="ghost"
              class="text-xs text-stone-400"
              @click="revertSection(section)"
            >
              انصراف
            </BaseButton>
            <BaseButton
              size="sm"
              :disabled="savingId === section.id || !isDirty(section)"
              class="text-xs font-black px-4"
              @click="handleSaveSection(section)"
            >
              <Loader2 v-if="savingId === section.id" class="w-3.5 h-3.5 animate-spin ml-1" />
              <Check v-else class="w-3.5 h-3.5 ml-1" />
              ذخیره تغییرات
            </BaseButton>
          </div>
        </div>
      </div>
    </SectionErrorBoundary>
  </div>
</template>
