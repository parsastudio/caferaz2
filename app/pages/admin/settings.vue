<script setup lang="ts">
import {
  Search,
  X,
  Tag,
  Check,
  Loader2,
  Layers,
  AlertCircle,
  RotateCcw,
} from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

const toast = useToast();
const { siteContent: globalSiteContent, mainProduct: globalMainProduct } =
  useSiteData();

const { data, status, error, refresh } = await useFetch<{
  siteContent: SiteContent;
  product: { id: string; name: string; description: string } | null;
}>('/api/admin/settings', {
  key: 'admin-settings-content',
});

const searchQuery = ref('');
const selectedTag = ref<string | null>(null);
const savedValues = ref<Record<string, string>>({});
const values = ref<Record<string, string>>({});
const savingPath = ref<string | null>(null);

const allItems = computed<FlattenedContentItem[]>(() => {
  if (!data.value) return [];
  const list = flattenContent(data.value.siteContent);
  if (data.value.product) {
    list.unshift(
      {
        path: 'product.name',
        value: data.value.product.name,
        isMultiline: false,
      },
      {
        path: 'product.description',
        value: data.value.product.description,
        isMultiline: true,
      },
    );
  }
  return list;
});

watch(
  allItems,
  (items) => {
    const nextSaved: Record<string, string> = {};
    const nextValues: Record<string, string> = { ...values.value };
    for (const item of items) {
      const prevSaved = savedValues.value[item.path];
      const prevVal = values.value[item.path];
      const wasDirty =
        prevSaved !== undefined && prevVal !== undefined && prevVal !== prevSaved;
      nextSaved[item.path] = item.value;
      if (!wasDirty) {
        nextValues[item.path] = item.value;
      }
    }
    savedValues.value = nextSaved;
    values.value = nextValues;
  },
  { immediate: true },
);

const cleanQuery = computed(() => searchQuery.value.trim());
const isSearchActive = computed(() => cleanQuery.value.length >= 3);
const isFilterActive = computed(
  () => isSearchActive.value || selectedTag.value !== null,
);

const filteredItems = computed(() => {
  if (!isFilterActive.value) return [];

  const rawQuery = cleanQuery.value.toLowerCase();
  const normalizedQuery = toEnglishDigits(rawQuery);

  return allItems.value.filter((item) => {
    const currentVal = values.value[item.path] ?? item.value;
    const origVal = savedValues.value[item.path] ?? item.value;
    if (currentVal !== origVal) return true;

    if (
      selectedTag.value &&
      !isItemMatchingCategory(item.path, selectedTag.value)
    ) {
      return false;
    }

    if (!isSearchActive.value) return true;

    const baseVal = origVal.toLowerCase();
    const normalizedBaseVal = toEnglishDigits(baseVal);
    const pathStr = item.path.toLowerCase();

    return (
      baseVal.includes(rawQuery) ||
      normalizedBaseVal.includes(normalizedQuery) ||
      pathStr.includes(rawQuery) ||
      pathStr.includes(normalizedQuery)
    );
  });
});

function toggleTag(tagId: string) {
  selectedTag.value = selectedTag.value === tagId ? null : tagId;
}

function isItemDirty(item: FlattenedContentItem): boolean {
  return (
    (values.value[item.path] ?? item.value) !==
    (savedValues.value[item.path] ?? item.value)
  );
}

function revertItem(path: string) {
  if (savedValues.value[path] !== undefined) {
    values.value[path] = savedValues.value[path];
  }
}

async function handleSaveItem(path: string) {
  if (savingPath.value) return;
  const valToSave = values.value[path] ?? '';
  savingPath.value = path;

  try {
    const res = await $fetch<{ success: boolean; message: string }>(
      '/api/admin/settings',
      {
        method: 'PATCH',
        body: {
          path,
          newValue: valToSave,
          productId: data.value?.product?.id,
        },
      },
    );

    savedValues.value[path] = valToSave;

    if (path === 'product.name') {
      if (data.value?.product) {
        data.value.product.name = valToSave;
      }
      if (globalMainProduct.value) {
        globalMainProduct.value = {
          ...globalMainProduct.value,
          name: valToSave,
        };
      }
    } else if (path === 'product.description') {
      if (data.value?.product) {
        data.value.product.description = valToSave;
      }
      if (globalMainProduct.value) {
        globalMainProduct.value = {
          ...globalMainProduct.value,
          description: valToSave,
        };
      }
    } else {
      const updatedNested = setNestedValue(
        globalSiteContent.value,
        path,
        valToSave,
      );
      const merged = deepMergeSiteContent(
        globalSiteContent.value,
        updatedNested,
      );
      globalSiteContent.value = merged;
      if (data.value) {
        data.value.siteContent = merged;
      }
    }

    toast.success(res.message || 'تغییرات با موفقیت ذخیره شد.');
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در ثبت تغییرات.'));
  } finally {
    savingPath.value = null;
  }
}
</script>

<template>
  <div class="space-y-8 text-right max-w-4xl" dir="rtl">
    <div>
      <h1 class="text-2xl font-black text-stone-100">
        مدیریت و ویرایش سریع متون سایت
      </h1>
      <p class="text-xs text-stone-400 mt-1">
        عبارت مورد نظر خود را در باکس زیر جستجو و مستقیماً ویرایش نمایید.
      </p>
    </div>

    <div v-if="status === 'pending' && !data" class="space-y-4">
      <BaseSkeleton class="h-48 w-full rounded-3xl" />
      <BaseSkeleton class="h-44 w-full rounded-3xl" />
    </div>

    <div
      v-else-if="error && !data"
      class="bg-stone-900/40 border border-stone-800 rounded-2xl p-8 text-center space-y-4"
    >
      <AlertCircle class="w-8 h-8 text-red-400 mx-auto" />
      <p class="text-xs font-bold text-stone-300">
        خطا در بارگذاری متون سایت.
      </p>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
        تلاش مجدد
      </BaseButton>
    </div>

    <SectionErrorBoundary
      v-else
      fallback-message="خطایی در نمایش ویرایشگر متون سایت رخ داد."
    >
      <div class="space-y-6">
        <div
          class="bg-stone-900/40 border border-stone-800 p-4 sm:p-6 rounded-3xl space-y-5"
        >
          <!-- هدر و باکس جستجو -->
          <div class="space-y-4">
            <div
              class="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div class="flex items-center gap-2.5">
                <div
                  class="w-10 h-10 rounded-2xl bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center"
                >
                  <Search class="w-5 h-5" />
                </div>
                <div>
                  <h2 class="text-sm font-black text-stone-100">
                    جستجوی آنی و فیلتر برچسبی متون
                  </h2>
                  <p class="text-xs text-stone-400 mt-0.5">
                    عبارت را جستجو کنید یا یکی از برچسب‌های زیر را برای نمایش سریع
                    انتخاب فرمایید.
                  </p>
                </div>
              </div>

              <div
                v-if="isFilterActive"
                class="flex items-center gap-2 self-end sm:self-auto"
              >
                <span
                  class="text-xs font-bold text-stone-400 bg-stone-950 px-3 py-1.5 rounded-xl border border-stone-850 font-sans"
                >
                  {{ toPersianDigits(filteredItems.length) }} مورد یافت شد
                </span>
              </div>
            </div>

            <div class="relative">
              <input
                v-model="searchQuery"
                type="text"
                placeholder="جستجوی متن یا کلید (مثال: ۰۹۰۰، ارسال سریع، ایتا، قهوه...)"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-2xl pr-11 pl-11 py-3.5 text-xs sm:text-sm text-stone-100 outline-none transition-all font-medium placeholder:text-stone-600"
              />
              <Search
                class="w-5 h-5 text-stone-500 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <button
                v-if="searchQuery"
                type="button"
                aria-label="پاک کردن جستجو"
                class="absolute left-3 top-1/2 -translate-y-1/2 p-1 text-stone-500 hover:text-stone-300 hover:bg-stone-850 rounded-lg cursor-pointer transition-all"
                @click="searchQuery = ''"
              >
                <X class="w-4 h-4" />
              </button>
            </div>
            <p
              v-if="cleanQuery.length > 0 && cleanQuery.length < 3"
              class="text-[11px] text-amber-400 font-bold"
            >
              برای شروع جستجوی متنی، حداقل ۳ کاراکتر وارد کنید.
            </p>
          </div>

          <!-- فیلتر برچسب‌ها -->
          <div class="pt-1 border-t border-stone-800/60 space-y-2.5">
            <span
              class="text-[11px] font-bold text-stone-400 flex items-center gap-1.5"
            >
              <Tag class="w-3.5 h-3.5 text-gold-500" />
              فیلتر سریع بر اساس برچسب بخش‌های سایت:
            </span>

            <div class="flex flex-wrap items-center gap-2">
              <button
                v-for="tag in CATEGORY_TAGS"
                :key="tag.id"
                type="button"
                :class="[
                  'px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 select-none border',
                  selectedTag === tag.id
                    ? 'bg-gold-500 text-stone-950 border-gold-500 font-black shadow-md shadow-gold-500/15 scale-105'
                    : 'bg-stone-950/80 hover:bg-stone-900 border-stone-800 text-stone-300 hover:text-gold-400 hover:border-gold-500/30',
                ]"
                @click="toggleTag(tag.id)"
              >
                <span class="text-sm">{{ tag.emoji }}</span>
                <span>{{ tag.label }}</span>
              </button>

              <button
                v-if="selectedTag"
                type="button"
                class="px-2.5 py-2 rounded-xl text-xs font-bold text-stone-400 hover:text-red-400 hover:bg-red-500/10 border border-stone-855 transition-all cursor-pointer flex items-center gap-1"
                @click="selectedTag = null"
              >
                <X class="w-3.5 h-3.5" />
                <span>حذف فیلتر برچسب</span>
              </button>
            </div>
          </div>
        </div>

        <!-- نتایج ویرایشگر -->
        <div
          v-if="!isFilterActive"
          class="text-center py-16 border border-dashed border-stone-850/80 bg-stone-900/10 rounded-3xl p-8 space-y-3"
        >
          <div
            class="w-12 h-12 rounded-2xl bg-gold-500/10 border border-gold-500/20 text-gold-500 flex items-center justify-center mx-auto"
          >
            <Layers class="w-6 h-6" />
          </div>
          <p class="text-sm font-bold text-stone-300">
            برای ویرایش، کلمه مورد نظر را جستجو کنید یا یکی از برچسب‌های بالا را
            انتخاب نمایید.
          </p>
          <p class="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
            با انتخاب هر برچسب، تمامی عبارات و متون مربوط به آن بخش از سایت یکجا
            نمایش داده خواهند شد.
          </p>
        </div>

        <div
          v-else-if="filteredItems.length === 0"
          class="text-center py-16 border border-dashed border-stone-850 bg-stone-900/10 rounded-3xl p-8 space-y-2"
        >
          <p class="text-xs text-stone-400 font-bold">
            متنی مطابق با فیلتر یا عبارت انتخابی پیدا نشد.
          </p>
        </div>

        <div v-else class="space-y-4">
          <div
            v-for="item in filteredItems"
            :key="item.path"
            :class="[
              'bg-stone-900/30 border p-4 sm:p-5 rounded-2xl transition-all space-y-3',
              isItemDirty(item)
                ? 'border-gold-500/40 bg-gold-500/5 shadow-lg shadow-gold-500/5'
                : 'border-stone-850 hover:border-stone-800',
            ]"
          >
            <div
              class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-850/80 pb-2.5"
            >
              <div class="flex items-center gap-2 flex-wrap">
                <span
                  class="text-[11px] font-bold text-gold-400 font-sans tracking-wide bg-gold-500/10 px-2.5 py-0.5 rounded-lg border border-gold-500/20 w-fit"
                  dir="ltr"
                >
                  {{ item.path }}
                </span>

                <span
                  v-if="isItemDirty(item)"
                  class="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full font-bold animate-pulse"
                >
                  تغییر ذخیره‌نشده
                </span>
              </div>

              <span class="text-[10px] text-stone-500 font-medium">
                {{
                  item.path.startsWith('product.')
                    ? 'مشخصات محصول (پایگاه داده)'
                    : 'تنظیمات محتوا'
                }}
              </span>
            </div>

            <div
              class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
            >
              <div class="flex-1">
                <textarea
                  v-if="item.isMultiline"
                  v-model="values[item.path]"
                  rows="3"
                  class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl p-3 text-xs sm:text-sm text-stone-100 outline-none resize-none leading-relaxed transition-all font-medium"
                />
                <input
                  v-else
                  v-model="values[item.path]"
                  type="text"
                  class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-stone-100 outline-none transition-all font-medium"
                />
              </div>

              <BaseButton
                v-if="isItemDirty(item)"
                variant="ghost"
                size="sm"
                class="h-10 px-3 text-xs text-stone-400 hover:text-stone-100 rounded-xl shrink-0 self-end sm:self-auto"
                @click="revertItem(item.path)"
              >
                <RotateCcw class="w-3.5 h-3.5" />
              </BaseButton>
              <BaseButton
                :disabled="savingPath === item.path || !isItemDirty(item)"
                :class="[
                  'font-black px-5 py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 shrink-0 self-end sm:self-auto h-10',
                  isItemDirty(item)
                    ? 'bg-gold-500 hover:bg-gold-600 text-stone-950 shadow-md shadow-gold-500/10'
                    : 'bg-stone-800 text-stone-400 opacity-60',
                ]"
                @click="handleSaveItem(item.path)"
              >
                <template v-if="savingPath === item.path">
                  <Loader2 class="w-3.5 h-3.5 animate-spin" />
                  در حال ذخیره...
                </template>
                <template v-else>
                  <Check class="w-3.5 h-3.5" />
                  ذخیره تغییر
                </template>
              </BaseButton>
            </div>
          </div>
        </div>
      </div>
    </SectionErrorBoundary>
  </div>
</template>
