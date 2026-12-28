<script setup lang="ts">
import {
  Package,
  Plus,
  Search,
  Edit3,
  Trash2,
  Power,
  Star,
  AlertCircle,
  RotateCcw,
  Loader2,
  Check,
  Image as ImageIcon,
} from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

const toast = useToast();
const { uploadingKey, uploadErrors, uploadImage } = useAdminUpload();

const { data, status, error, refresh } = await useFetch<{
  sections: StoreSectionDto[];
  items: CatalogItemDto[];
}>('/api/admin/catalog', {
  key: 'admin-catalog-list',
  default: () => ({ sections: [], items: [] }),
});

const sectionFilter = ref<string>('all');
const searchQuery = ref('');
const isModalOpen = ref(false);
const editingId = ref<string | null>(null);
const isSubmitting = ref(false);
const activeItemId = ref<string | null>(null);
const confirmDeleteItem = ref<CatalogItemDto | null>(null);

const formSectionId = ref('');
const formTitle = ref('');
const formSubtitle = ref('');
const formDescription = ref('');
const formUnitLabel = ref('');
const formPrice = ref<number>(0);
const formStockCount = ref<number>(0);
const formTrackStock = ref(true);
const formImageUrl = ref<string | null>(null);
const formBadgeText = ref('');
const formIsFeatured = ref(false);
const formIsActive = ref(true);
const formSortOrder = ref<number>(0);
const formError = ref<string | null>(null);

const sectionsMap = computed(
  () => new Map(data.value.sections.map((s) => [s.id, s])),
);

const filteredItems = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return data.value.items.filter((item) => {
    if (sectionFilter.value !== 'all' && item.sectionId !== sectionFilter.value) {
      return false;
    }
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.unitLabel.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q)
    );
  });
});

function openCreateModal() {
  editingId.value = null;
  formSectionId.value =
    sectionFilter.value !== 'all'
      ? sectionFilter.value
      : (data.value.sections[0]?.id ?? '');
  formTitle.value = '';
  formSubtitle.value = '';
  formDescription.value = '';
  formUnitLabel.value = '';
  formPrice.value = 0;
  formStockCount.value = 20;
  formTrackStock.value = true;
  formImageUrl.value = null;
  formBadgeText.value = '';
  formIsFeatured.value = false;
  formIsActive.value = true;
  formSortOrder.value = 0;
  formError.value = null;
  isModalOpen.value = true;
}

function openEditModal(item: CatalogItemDto) {
  editingId.value = item.id;
  formSectionId.value = item.sectionId;
  formTitle.value = item.title;
  formSubtitle.value = item.subtitle;
  formDescription.value = item.description;
  formUnitLabel.value = item.unitLabel;
  formPrice.value = item.price;
  formStockCount.value = item.stockCount;
  formTrackStock.value = item.trackStock;
  formImageUrl.value = item.imageUrl;
  formBadgeText.value = item.badgeText ?? '';
  formIsFeatured.value = item.isFeatured;
  formIsActive.value = item.isActive;
  formSortOrder.value = item.sortOrder;
  formError.value = null;
  isModalOpen.value = true;
}

function openAddVariantModal(item: CatalogItemDto) {
  editingId.value = null;
  formSectionId.value = item.sectionId;
  formTitle.value = extractBaseCatalogTitle(item.title);
  formSubtitle.value = item.subtitle;
  formDescription.value = item.description;
  formUnitLabel.value = '';
  formPrice.value = 0;
  formStockCount.value = 25;
  formTrackStock.value = item.trackStock;
  formImageUrl.value = item.imageUrl;
  formBadgeText.value = item.badgeText ?? '';
  formIsFeatured.value = item.isFeatured;
  formIsActive.value = true;
  formSortOrder.value = item.sortOrder + 1;
  formError.value = null;
  isModalOpen.value = true;
}

async function handleImageSelect(file: File) {
  const url = await uploadImage('catalog_modal', file, 'catalog_item');
  if (url) {
    formImageUrl.value = url;
  }
}

function parsePriceInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const clean = sanitizeNumericString(target.value);
  formPrice.value = clean === '' ? 0 : parseInt(clean, 10);
}

async function handleSaveItem() {
  if (isSubmitting.value) return;
  formError.value = null;

  const parsed = CreateCatalogItemInputSchema.safeParse({
    sectionId: formSectionId.value,
    title: formTitle.value,
    subtitle: formSubtitle.value,
    description: formDescription.value,
    unitLabel: formUnitLabel.value,
    price: Number(formPrice.value),
    stockCount: Number(formStockCount.value) || 0,
    trackStock: formTrackStock.value,
    imageUrl: formImageUrl.value,
    badgeText: formBadgeText.value.trim() || null,
    isFeatured: formIsFeatured.value,
    isActive: formIsActive.value,
    sortOrder: Number(formSortOrder.value) || 0,
  });

  if (!parsed.success) {
    formError.value =
      parsed.error.issues[0]?.message || 'اطلاعات محصول نامعتبر است.';
    return;
  }

  isSubmitting.value = true;
  try {
    if (editingId.value) {
      const res = await $fetch<{
        success: boolean;
        message: string;
        item: CatalogItemDto;
      }>(`/api/admin/catalog/${editingId.value}`, {
        method: 'PUT',
        body: parsed.data,
      });
      data.value.items = data.value.items.map((it) =>
        it.id === editingId.value ? res.item : it,
      );
      toast.success(res.message);
    } else {
      const res = await $fetch<{
        success: boolean;
        message: string;
        item: CatalogItemDto;
      }>('/api/admin/catalog', {
        method: 'POST',
        body: parsed.data,
      });
      data.value.items = [...data.value.items, res.item];
      toast.success(res.message);
    }
    isModalOpen.value = false;
  } catch (err) {
    formError.value = extractErrorMessage(err, 'خطا در ذخیره محصول.');
  } finally {
    isSubmitting.value = false;
  }
}

async function handleToggleFlag(
  item: CatalogItemDto,
  field: 'isActive' | 'isFeatured',
) {
  if (activeItemId.value) return;
  activeItemId.value = item.id;
  try {
    const res = await $fetch<{
      success: boolean;
      item: CatalogItemDto;
    }>(`/api/admin/catalog/${item.id}`, {
      method: 'PATCH',
      body: { [field]: !item[field] },
    });
    data.value.items = data.value.items.map((it) =>
      it.id === item.id ? res.item : it,
    );
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در تغییر وضعیت محصول.'));
  } finally {
    activeItemId.value = null;
  }
}

async function executeDeleteItem() {
  const item = confirmDeleteItem.value;
  if (!item || activeItemId.value) return;
  activeItemId.value = item.id;
  try {
    const res = await $fetch<{ success: boolean; message: string }>(
      `/api/admin/catalog/${item.id}`,
      { method: 'DELETE' },
    );
    data.value.items = data.value.items.filter((it) => it.id !== item.id);
    toast.success(res.message);
    confirmDeleteItem.value = null;
  } catch (err) {
    toast.error(extractErrorMessage(err, 'خطا در حذف محصول.'));
  } finally {
    activeItemId.value = null;
  }
}
</script>

<template>
  <div class="space-y-8 text-right" dir="rtl">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-black text-stone-100">
          مدیریت قهوه فوری و پودریجات
        </h1>
        <p class="text-xs text-stone-400 mt-1">
          افزودن، ویرایش تصویر، قیمت‌گذاری، کنترل موجودی و انتخاب محصولات ویژه صفحه اصلی
        </p>
      </div>
      <BaseButton class="text-xs font-black px-5" @click="openCreateModal">
        <Plus class="w-4 h-4 ml-1" />
        افزودن محصول جدید
      </BaseButton>
    </div>

    <div v-if="status === 'pending' && data.items.length === 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      <BaseSkeleton v-for="i in 3" :key="i" class="h-80 rounded-3xl" />
    </div>

    <div
      v-else-if="error && data.items.length === 0"
      class="bg-stone-900/40 border border-stone-800 rounded-2xl p-8 text-center space-y-4"
    >
      <AlertCircle class="w-8 h-8 text-red-400 mx-auto" />
      <p class="text-xs font-bold text-stone-300">خطا در دریافت محصولات کاتالوگ.</p>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
        تلاش مجدد
      </BaseButton>
    </div>

    <SectionErrorBoundary
      v-else
      fallback-message="خطایی در نمایش کاتالوگ محصولات رخ داد."
    >
      <div class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-center gap-2 bg-stone-900/40 p-1 rounded-2xl border border-stone-850 overflow-x-auto whitespace-nowrap">
            <button
              type="button"
              :class="[
                'px-4 py-2 rounded-xl text-xs font-bold cursor-pointer',
                sectionFilter === 'all'
                  ? 'bg-gold-500 text-stone-950 font-black'
                  : 'text-stone-400 hover:text-stone-200',
              ]"
              @click="sectionFilter = 'all'"
            >
              همه ({{ toPersianDigits(data.items.length) }})
            </button>
            <button
              v-for="s in data.sections"
              :key="s.id"
              type="button"
              :class="[
                'px-4 py-2 rounded-xl text-xs font-bold cursor-pointer',
                sectionFilter === s.id
                  ? 'bg-gold-500 text-stone-950 font-black'
                  : 'text-stone-400 hover:text-stone-200',
              ]"
              @click="sectionFilter = s.id"
            >
              {{ s.title }}
            </button>
          </div>

          <div class="relative w-full sm:w-64">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="جستجو در نام یا بسته‌بندی..."
              class="w-full bg-stone-900 border border-stone-800 focus:border-gold-500 rounded-xl pr-9 pl-3 py-2 text-xs text-stone-100 outline-none"
            />
            <Search class="w-4 h-4 text-stone-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div
          v-if="filteredItems.length === 0"
          class="text-center py-16 border border-dashed border-stone-850 bg-stone-900/10 rounded-3xl space-y-3"
        >
          <Package class="w-10 h-10 text-stone-600 mx-auto" />
          <p class="text-xs text-stone-400 font-bold">محصولی در این بخش یافت نشد.</p>
        </div>

        <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div
            v-for="item in filteredItems"
            :key="item.id"
            :class="[
              'bg-stone-900/35 border rounded-3xl overflow-hidden flex flex-col justify-between transition-all',
              item.isActive ? 'border-stone-800 hover:border-gold-500/40' : 'border-stone-850 opacity-60',
            ]"
          >
            <div class="relative aspect-square bg-stone-950 overflow-hidden">
              <img
                v-if="item.imageUrl"
                :src="item.imageUrl"
                :alt="item.title"
                class="w-full h-full object-cover"
              />
              <div v-else class="w-full h-full flex items-center justify-center text-stone-700">
                <ImageIcon class="w-12 h-12" :stroke-width="1.25" />
              </div>

              <div class="absolute top-3 right-3 flex flex-wrap gap-1.5">
                <BaseBadge class="bg-stone-950/85 border-stone-700 text-stone-200 text-[10px]">
                  {{ sectionsMap.get(item.sectionId)?.title || 'بخش' }}
                </BaseBadge>
                <BaseBadge v-if="item.badgeText" class="text-[10px]">
                  {{ item.badgeText }}
                </BaseBadge>
              </div>
            </div>

            <div class="p-4 space-y-3">
              <div>
                <h3 class="text-sm font-black text-stone-100">{{ item.title }}</h3>
                <p class="text-[11px] text-stone-400 mt-0.5 line-clamp-1">
                  {{ item.unitLabel }}
                  <span v-if="item.subtitle"> • {{ item.subtitle }}</span>
                </p>
              </div>

              <div class="flex items-center justify-between text-xs pt-2 border-t border-stone-850">
                <span class="text-gold-400 font-black text-sm font-sans">
                  {{ formatPersianNumber(item.price) }} <span class="text-[10px] text-stone-400">تومان</span>
                </span>
                <span
                  :class="[
                    'text-[11px] font-bold font-sans',
                    !item.trackStock
                      ? 'text-emerald-400'
                      : item.stockCount === 0
                        ? 'text-red-400'
                        : item.stockCount <= 5
                          ? 'text-amber-400'
                          : 'text-stone-300',
                  ]"
                >
                  {{
                    !item.trackStock
                      ? 'نامحدود'
                      : `${toPersianDigits(item.stockCount)} عدد موجود`
                  }}
                </span>
              </div>

              <div class="flex items-center justify-between pt-2 border-t border-stone-850 gap-1.5">
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    :disabled="activeItemId === item.id"
                    :title="item.isActive ? 'فعال' : 'غیرفعال'"
                    :class="[
                      'p-2 rounded-xl border cursor-pointer transition-colors',
                      item.isActive
                        ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                        : 'text-stone-500 border-stone-800 bg-stone-950',
                    ]"
                    @click="handleToggleFlag(item, 'isActive')"
                  >
                    <Power class="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    :disabled="activeItemId === item.id"
                    title="نمایش در صفحه اصلی"
                    :class="[
                      'p-2 rounded-xl border cursor-pointer transition-colors',
                      item.isFeatured
                        ? 'text-gold-400 border-gold-500/30 bg-gold-500/10'
                        : 'text-stone-500 border-stone-800 bg-stone-950',
                    ]"
                    @click="handleToggleFlag(item, 'isFeatured')"
                  >
                    <Star :class="['w-3.5 h-3.5', item.isFeatured ? 'fill-gold-400' : '']" />
                  </button>
                </div>

                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    title="افزودن وزن یا بسته‌بندی دیگر برای همین محصول"
                    class="px-2.5 py-2 rounded-xl border border-brass/30 text-brass hover:bg-brass/10 cursor-pointer inline-flex items-center gap-1 text-[10px] font-bold"
                    @click="openAddVariantModal(item)"
                  >
                    <Plus class="w-3 h-3" />
                    <span>وزن دیگر</span>
                  </button>
                  <button
                    type="button"
                    class="p-2 rounded-xl border border-stone-800 text-blue-400 hover:bg-blue-500/10 cursor-pointer"
                    @click="openEditModal(item)"
                  >
                    <Edit3 class="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    class="p-2 rounded-xl border border-stone-800 text-stone-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    @click="confirmDeleteItem = item"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- مودال افزودن / ویرایش محصول -->
        <BaseModal
          v-model:open="isModalOpen"
          max-width-class="sm:max-w-xl"
          content-class="p-5 sm:p-6"
        >
          <div class="space-y-1 text-right mb-4">
            <h3 class="text-lg font-black text-gold-400">
              {{ editingId ? 'ویرایش محصول' : 'افزودن محصول بسته‌ای جدید' }}
            </h3>
            <p class="text-xs text-stone-400">
              مشخصات پایه محصول را تکمیل کنید. تصویر به صورت خودکار به WebP بهینه می‌شود.
            </p>
          </div>

          <form class="space-y-4 text-right" @submit.prevent="handleSaveItem">
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
              <div class="sm:col-span-5">
                <AdminImageUploader
                  :image-url="formImageUrl"
                  aspect-class="aspect-square"
                  recommendation="پیشنهاد: مربع ۱:۱"
                  :is-uploading="uploadingKey === 'catalog_modal'"
                  :error="uploadErrors.catalog_modal"
                  @select-file="handleImageSelect"
                  @remove="formImageUrl = null"
                />
              </div>

              <div class="sm:col-span-7 space-y-3">
                <div class="space-y-1">
                  <label class="text-xs font-bold text-stone-300">بخش:</label>
                  <select
                    v-model="formSectionId"
                    class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-3 py-2.5 text-xs text-stone-200 outline-none"
                  >
                    <option v-for="s in data.sections" :key="s.id" :value="s.id">
                      {{ s.title }}
                    </option>
                  </select>
                </div>

                <div class="space-y-1">
                  <label class="text-xs font-bold text-stone-300">نام محصول:</label>
                  <input
                    v-model="formTitle"
                    type="text"
                    placeholder="مثال: قهوه فوری گلد ویژه"
                    class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-3 py-2.5 text-xs text-stone-100 outline-none"
                  />
                </div>

                <div class="space-y-1">
                  <label class="text-xs font-bold text-stone-300">مشخصه بسته‌بندی:</label>
                  <input
                    v-model="formUnitLabel"
                    type="text"
                    placeholder="مثال: شیشه ۲۰۰ گرمی"
                    class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-3 py-2.5 text-xs text-stone-100 outline-none"
                  />
                </div>

                <div class="space-y-1">
                  <label class="text-xs font-bold text-stone-300">برچسب اختیاری (Badge):</label>
                  <input
                    v-model="formBadgeText"
                    type="text"
                    placeholder="مثال: پرفروش / جدید"
                    class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-3 py-2.5 text-xs text-stone-100 outline-none"
                  />
                </div>
              </div>
            </div>

            <div class="space-y-1">
              <label class="text-xs font-bold text-stone-300">زیرتیتر کوتاه:</label>
              <input
                v-model="formSubtitle"
                type="text"
                placeholder="مثال: فریز درای معطر با تلخی ملایم"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-3 py-2.5 text-xs text-stone-100 outline-none"
              />
            </div>

            <div class="space-y-1">
              <label class="text-xs font-bold text-stone-300">توضیحات:</label>
              <textarea
                v-model="formDescription"
                rows="2"
                class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl p-3 text-xs text-stone-100 outline-none resize-none"
              />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div class="space-y-1">
                <label class="text-xs font-bold text-stone-300">قیمت (تومان):</label>
                <input
                  type="text"
                  inputmode="numeric"
                  :value="formatPersianNumber(formPrice)"
                  class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-3 py-2.5 text-xs text-gold-400 font-black text-center font-sans outline-none"
                  @input="parsePriceInput"
                />
              </div>

              <div class="space-y-1">
                <label class="text-xs font-bold text-stone-300">موجودی عددی:</label>
                <input
                  v-model.number="formStockCount"
                  type="number"
                  min="0"
                  dir="ltr"
                  :disabled="!formTrackStock"
                  class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-3 py-2.5 text-xs text-stone-100 text-center font-sans outline-none disabled:opacity-40"
                />
              </div>

              <div class="space-y-1">
                <label class="text-xs font-bold text-stone-300">ترتیب نمایش:</label>
                <input
                  v-model.number="formSortOrder"
                  type="number"
                  min="0"
                  dir="ltr"
                  class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 rounded-xl px-3 py-2.5 text-xs text-stone-100 text-center font-sans outline-none"
                />
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-4 pt-1 text-xs font-bold text-stone-300">
              <label class="flex items-center gap-2 cursor-pointer">
                <input v-model="formTrackStock" type="checkbox" class="accent-gold-500 w-4 h-4" />
                کنترل خودکار موجودی
              </label>
              <label class="flex items-center gap-2 cursor-pointer">
                <input v-model="formIsFeatured" type="checkbox" class="accent-gold-500 w-4 h-4" />
                نمایش در صفحه اصلی
              </label>
              <label class="flex items-center gap-2 cursor-pointer">
                <input v-model="formIsActive" type="checkbox" class="accent-gold-500 w-4 h-4" />
                فعال
              </label>
            </div>

            <p v-if="formError" class="text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-3">
              {{ formError }}
            </p>

            <div class="flex justify-end gap-2 pt-3 border-t border-stone-850">
              <BaseButton type="button" variant="ghost" @click="isModalOpen = false">
                انصراف
              </BaseButton>
              <BaseButton type="submit" :disabled="isSubmitting" class="px-5 font-black text-xs">
                <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin ml-1" />
                <Check v-else class="w-4 h-4 ml-1" />
                {{ editingId ? 'ذخیره ویرایش' : 'ثبت محصول' }}
              </BaseButton>
            </div>
          </form>
        </BaseModal>

        <BaseConfirmModal
          :open="Boolean(confirmDeleteItem)"
          title="حذف محصول"
          :description="`آیا از حذف «${confirmDeleteItem?.title ?? ''}» اطمینان دارید؟ سفارش‌های قبلی مشتری‌ها بدون آسیب حفظ می‌شوند.`"
          :is-loading="Boolean(activeItemId)"
          @update:open="(val) => !val && (confirmDeleteItem = null)"
          @confirm="executeDeleteItem"
        />
      </div>
    </SectionErrorBoundary>
  </div>
</template>
