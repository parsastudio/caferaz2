<script setup lang="ts">
import {
  Star,
  Trash,
  Reply,
  Check,
  EyeOff,
  Eye,
  Edit3,
  ShieldAlert,
  X,
  AlertCircle,
  RotateCcw,
  Search,
} from 'lucide-vue-next';

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
});

const toast = useToast();
const { setAuthStatus } = useAuthState();

const COMMENT_STATUS_META: Record<
  CommentStatus,
  { label: string; className: string }
> = {
  approved: {
    label: 'منتشر شده',
    className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[9px]',
  },
  pending: {
    label: 'در انتظار تایید',
    className:
      'bg-amber-500/10 text-amber-400 border-amber-500/20 text-[9px] animate-pulse',
  },
  rejected: {
    label: 'رد شده',
    className: 'bg-red-500/10 text-red-400 border-red-500/20 text-[9px]',
  },
  spam: {
    label: 'اسپم',
    className: 'bg-red-500/10 text-red-400 border-red-500/20 text-[9px]',
  },
};

function getCommentStatusMeta(status?: CommentStatus) {
  return COMMENT_STATUS_META[status ?? 'pending'];
}

const { data, status, error, refresh } = await useFetch<{
  productId: string;
  comments: CommentDto[];
}>('/api/admin/comments', {
  key: 'admin-comments-list',
  default: () => ({ productId: 'prod_coffee_bulk_01', comments: [] }),
});

const comments = computed({
  get: () => data.value.comments,
  set: (next) => {
    data.value.comments = next;
  },
});
const productId = computed(() => data.value.productId || 'prod_coffee_bulk_01');

const statusFilter = ref<'all' | CommentStatus>('all');
const searchQuery = ref('');
const replyTargetId = ref<string | null>(null);
const editTargetId = ref<string | null>(null);
const editText = ref('');
const replyAdminName = ref('پشتیبان کافه راز');
const replyTexts = ref<Record<string, string>>({});
const activeCommentId = ref<string | null>(null);
const confirmDeleteCommentId = ref<string | null>(null);

function flattenAllComments(list: CommentDto[]): CommentDto[] {
  const flat: CommentDto[] = [];
  for (const node of list) {
    flat.push(node);
    if (node.replies?.length) {
      flat.push(...flattenAllComments(node.replies));
    }
  }
  return flat;
}

const allFlatComments = computed(() => flattenAllComments(comments.value));
const totalCount = computed(() => allFlatComments.value.length);
const pendingCount = computed(
  () =>
    allFlatComments.value.filter((c) => !c.status || c.status === 'pending')
      .length,
);
const approvedCount = computed(
  () => allFlatComments.value.filter((c) => c.status === 'approved').length,
);
const rejectedCount = computed(
  () => allFlatComments.value.filter((c) => c.status === 'rejected').length,
);
const spamCount = computed(
  () => allFlatComments.value.filter((c) => c.status === 'spam').length,
);

function subtreeMatchesStatus(node: CommentDto, target: CommentStatus): boolean {
  if ((node.status || 'pending') === target) return true;
  return (node.replies || []).some((r) => subtreeMatchesStatus(r, target));
}

const filteredComments = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return comments.value.filter((c) => {
    const matchStatus =
      statusFilter.value === 'all'
        ? true
        : subtreeMatchesStatus(c, statusFilter.value);
    if (!matchStatus) return false;
    if (!q) return true;
    const hay = [
      c.firstName,
      c.commentText,
      ...(c.replies || []).flatMap((r) => [r.firstName, r.commentText]),
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });
});

function startEdit(comment: { id: string; commentText: string }) {
  replyTargetId.value = null;
  editTargetId.value = comment.id;
  editText.value = comment.commentText;
}

function openReplyForm(commentId: string) {
  editTargetId.value = null;
  replyTargetId.value = commentId;
}

async function handleMaybeRedirect401(err: unknown): Promise<boolean> {
  const statusCode =
    typeof err === 'object' && err !== null && 'statusCode' in err
      ? (err as { statusCode?: number }).statusCode
      : undefined;
  if (statusCode === 401) {
    toast.error('نشست مدیریت منقضی شده است. لطفاً مجدداً وارد شوید.');
    await navigateTo('/admin-login?callbackUrl=/admin/comments');
    return true;
  }
  return false;
}

async function handleStatusChange(
  commentId: string,
  newStatus: 'approved' | 'rejected' | 'spam',
) {
  if (activeCommentId.value) return;
  activeCommentId.value = commentId;

  try {
    const res = await $fetch<{
      success: boolean;
      message: string;
      authStatus?: GlobalStatusBarData;
    }>(`/api/admin/comments/${commentId}`, {
      method: 'PATCH',
      body: { status: newStatus },
    });

    comments.value = updateCommentInTree(comments.value, commentId, (node) => ({
      ...node,
      status: newStatus,
    }));
    if (res.authStatus) {
      setAuthStatus(res.authStatus);
    }
    toast.success(res.message || 'وضعیت دیدگاه تغییر یافت.');
  } catch (err) {
    if (await handleMaybeRedirect401(err)) return;
    toast.error(extractErrorMessage(err, 'خطا در تغییر وضعیت دیدگاه.'));
  } finally {
    activeCommentId.value = null;
  }
}

async function handleSaveEdit(commentId: string) {
  if (activeCommentId.value || editText.value.trim().length < 5) {
    if (editText.value.trim().length < 5) {
      toast.error('متن دیدگاه باید حداقل ۵ کاراکتر باشد.');
    }
    return;
  }
  activeCommentId.value = commentId;

  try {
    const res = await $fetch<{ success: boolean; message: string }>(
      `/api/admin/comments/${commentId}`,
      {
        method: 'PATCH',
        body: { commentText: editText.value.trim() },
      },
    );

    comments.value = updateCommentInTree(comments.value, commentId, (node) => ({
      ...node,
      commentText: editText.value.trim(),
    }));
    editTargetId.value = null;
    toast.success(res.message || 'تغییرات ذخیره شد.');
  } catch (err) {
    if (await handleMaybeRedirect401(err)) return;
    toast.error(extractErrorMessage(err, 'خطا در ویرایش دیدگاه.'));
  } finally {
    activeCommentId.value = null;
  }
}

function promptDeleteComment(commentId: string) {
  if (activeCommentId.value) return;
  confirmDeleteCommentId.value = commentId;
}

async function executeDeleteComment() {
  const commentId = confirmDeleteCommentId.value;
  if (!commentId || activeCommentId.value) return;

  activeCommentId.value = commentId;
  try {
    const res = await $fetch<{
      success: boolean;
      message: string;
      authStatus?: GlobalStatusBarData;
    }>(`/api/admin/comments/${commentId}`, {
      method: 'DELETE',
    });

    comments.value = removeCommentFromTree(comments.value, commentId);
    if (res.authStatus) {
      setAuthStatus(res.authStatus);
    }
    toast.success(res.message || 'دیدگاه حذف شد.');
    confirmDeleteCommentId.value = null;
  } catch (err) {
    if (await handleMaybeRedirect401(err)) return;
    toast.error(extractErrorMessage(err, 'خطا در حذف دیدگاه.'));
  } finally {
    activeCommentId.value = null;
  }
}

async function handleReplySubmit(parentId: string) {
  const text = (replyTexts.value[parentId] || '').trim();
  if (activeCommentId.value || text.length < 5 || !replyAdminName.value.trim()) {
    if (text.length < 5) {
      toast.error('متن پاسخ باید حداقل ۵ کاراکتر باشد.');
    }
    return;
  }

  activeCommentId.value = parentId;
  try {
    const res = await $fetch<{
      success: boolean;
      message: string;
      comment: CommentDto;
    }>(`/api/admin/comments/${parentId}/reply`, {
      method: 'POST',
      body: {
        productId: productId.value,
        firstName: replyAdminName.value.trim(),
        commentText: text,
        rating: null,
        parentId,
      },
    });

    comments.value = insertCommentReply(
      comments.value,
      parentId,
      res.comment,
    );
    const { [parentId]: _removed, ...remainingReplies } = replyTexts.value;
    replyTexts.value = remainingReplies;
    replyTargetId.value = null;
    toast.success(res.message || 'پاسخ پشتیبان ثبت شد.');
  } catch (err) {
    if (await handleMaybeRedirect401(err)) return;
    toast.error(extractErrorMessage(err, 'خطا در ثبت پاسخ.'));
  } finally {
    activeCommentId.value = null;
  }
}
</script>

<template>
  <div class="space-y-8 text-right" dir="rtl">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-black text-stone-100">
          مدیریت نظرات و پرسش‌ها
        </h1>
        <p class="text-xs text-stone-400 mt-1">
          تایید، رد، ویرایش یا پاسخ مستقیم به نظرات کاربران
        </p>
      </div>
      <div class="flex items-center gap-2">
        <div class="relative flex-1 sm:w-64">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="جستجو در نام یا متن دیدگاه..."
            class="w-full bg-stone-900 border border-stone-800 focus:border-gold-500 rounded-xl pr-9 pl-3 py-2 text-xs text-stone-100 outline-none"
          />
          <Search class="w-4 h-4 text-stone-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
        <BaseButton size="sm" variant="outline" @click="refresh()">
          <RotateCcw class="w-3.5 h-3.5" />
        </BaseButton>
      </div>
    </div>

    <div v-if="status === 'pending' && comments.length === 0" class="space-y-4">
      <BaseSkeleton class="h-12 w-full max-w-xl rounded-2xl" />
      <BaseSkeleton v-for="i in 3" :key="i" class="h-36 w-full rounded-2xl" />
    </div>

    <div
      v-else-if="error && comments.length === 0"
      class="bg-stone-900/40 border border-stone-800 rounded-2xl p-8 text-center space-y-4"
    >
      <AlertCircle class="w-8 h-8 text-red-400 mx-auto" />
      <p class="text-xs font-bold text-stone-300">خطا در بارگذاری دیدگاه‌ها.</p>
      <BaseButton size="sm" variant="outline" @click="refresh()">
        <RotateCcw class="w-3.5 h-3.5 ml-1.5" />
        تلاش مجدد
      </BaseButton>
    </div>

    <SectionErrorBoundary
      v-else
      fallback-message="خطایی در نمایش مدیریت دیدگاه‌ها رخ داد."
    >
      <div class="space-y-6">
        <div
          class="flex items-center gap-2 bg-stone-900/40 p-1 rounded-2xl border border-stone-850 max-w-full overflow-x-auto whitespace-nowrap select-none"
        >
          <button
            type="button"
            :class="[
              'px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer',
              statusFilter === 'all'
                ? 'bg-gold-500 text-stone-950 font-black shadow'
                : 'text-stone-400 hover:text-stone-200',
            ]"
            @click="statusFilter = 'all'"
          >
            همه دیدگاه‌ها ({{ toPersianDigits(totalCount) }})
          </button>

          <button
            type="button"
            :class="[
              'px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5',
              statusFilter === 'pending'
                ? 'bg-gold-500 text-stone-950 font-black shadow'
                : 'text-stone-400 hover:text-stone-200',
            ]"
            @click="statusFilter = 'pending'"
          >
            در انتظار تایید ({{ toPersianDigits(pendingCount) }})
            <span
              v-if="pendingCount > 0"
              class="w-2 h-2 rounded-full bg-red-500 animate-pulse"
            />
          </button>

          <button
            type="button"
            :class="[
              'px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer',
              statusFilter === 'approved'
                ? 'bg-gold-500 text-stone-950 font-black shadow'
                : 'text-stone-400 hover:text-stone-200',
            ]"
            @click="statusFilter = 'approved'"
          >
            منتشر شده ({{ toPersianDigits(approvedCount) }})
          </button>

          <button
            type="button"
            :class="[
              'px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer',
              statusFilter === 'rejected'
                ? 'bg-gold-500 text-stone-950 font-black shadow'
                : 'text-stone-400 hover:text-stone-200',
            ]"
            @click="statusFilter = 'rejected'"
          >
            رد شده ({{ toPersianDigits(rejectedCount) }})
          </button>

          <button
            type="button"
            :class="[
              'px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer',
              statusFilter === 'spam'
                ? 'bg-gold-500 text-stone-950 font-black shadow'
                : 'text-stone-400 hover:text-stone-200',
            ]"
            @click="statusFilter = 'spam'"
          >
            اسپم ({{ toPersianDigits(spamCount) }})
          </button>
        </div>

        <div
          v-if="filteredComments.length === 0"
          class="text-center py-14 border border-dashed border-stone-850 bg-stone-900/10 rounded-2xl"
        >
          <p class="text-xs text-stone-500">دیدگاهی در این بخش یافت نشد.</p>
        </div>

        <div v-else class="space-y-4">
          <div
            v-for="comment in filteredComments"
            :key="comment.id"
            class="bg-stone-900/30 border border-stone-800 rounded-2xl p-4 sm:p-5 space-y-4 text-right"
          >
            <div
              class="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div class="flex items-center gap-3">
                <div
                  class="w-10 h-10 rounded-full bg-stone-850 flex items-center justify-center text-xs font-black text-gold-500 shrink-0"
                >
                  {{ comment.firstName?.[0] || 'ک' }}
                </div>
                <div class="flex flex-col">
                  <span
                    class="text-xs font-bold text-stone-200 flex flex-wrap items-center gap-1.5"
                  >
                    <span>{{ comment.firstName || 'کاربر کافه راز' }}</span>
                    <BaseBadge :class="getCommentStatusMeta(comment.status).className">
                      {{ getCommentStatusMeta(comment.status).label }}
                    </BaseBadge>
                  </span>
                  <span class="text-[10px] text-stone-500 mt-0.5 font-sans">
                    {{ formatPersianJalaliDate(comment.createdAt) }}
                  </span>
                </div>
                <div
                  v-if="comment.rating"
                  class="flex items-center gap-1 bg-gold-500/10 border border-gold-500/25 text-gold-500 px-2 py-0.5 rounded-lg text-[10px] font-bold"
                >
                  <Star class="w-3 h-3 fill-gold-500 text-gold-500" />
                  <span>{{ toPersianDigits(comment.rating) }}</span>
                </div>
              </div>

              <div
                class="flex flex-wrap items-center gap-1.5 justify-start sm:justify-end"
              >
                <button
                  v-if="comment.status !== 'approved'"
                  type="button"
                  aria-label="تایید انتشار"
                  :disabled="activeCommentId === comment.id"
                  class="p-2 text-emerald-400 hover:bg-emerald-500/10 rounded-xl border border-stone-800 hover:border-emerald-500/30 transition-all cursor-pointer"
                  title="تایید انتشار"
                  @click="handleStatusChange(comment.id, 'approved')"
                >
                  <Eye class="w-4 h-4" />
                </button>
                <button
                  v-if="comment.status !== 'rejected'"
                  type="button"
                  aria-label="رد انتشار"
                  :disabled="activeCommentId === comment.id"
                  class="p-2 text-amber-500 hover:bg-amber-500/10 rounded-xl border border-stone-800 hover:border-amber-500/30 transition-all cursor-pointer"
                  title="رد انتشار"
                  @click="handleStatusChange(comment.id, 'rejected')"
                >
                  <EyeOff class="w-4 h-4" />
                </button>
                <button
                  v-if="comment.status !== 'spam'"
                  type="button"
                  aria-label="علامت‌گذاری به عنوان اسپم"
                  :disabled="activeCommentId === comment.id"
                  class="p-2 text-red-400 hover:bg-red-500/10 rounded-xl border border-stone-800 hover:border-red-500/30 transition-all cursor-pointer"
                  title="اسپم"
                  @click="handleStatusChange(comment.id, 'spam')"
                >
                  <ShieldAlert class="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="ویرایش دیدگاه"
                  :disabled="activeCommentId === comment.id"
                  class="p-2 text-blue-400 hover:bg-blue-500/10 rounded-xl border border-stone-800 hover:border-blue-500/30 transition-all cursor-pointer"
                  title="ویرایش"
                  @click="startEdit(comment)"
                >
                  <Edit3 class="w-4 h-4" />
                </button>
                <button
                  type="button"
                  :disabled="activeCommentId === comment.id"
                  class="flex items-center gap-1 px-2.5 py-1.5 text-xs text-gold-500 hover:bg-gold-500/10 rounded-xl border border-stone-800 hover:border-gold-500/30 transition-all cursor-pointer"
                  @click="openReplyForm(comment.id)"
                >
                  <Reply class="w-3.5 h-3.5" />
                  <span>پاسخ</span>
                </button>
                <button
                  type="button"
                  aria-label="حذف دائمی دیدگاه"
                  :disabled="activeCommentId === comment.id"
                  class="p-2 text-stone-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl border border-stone-800 hover:border-red-500/30 transition-all cursor-pointer"
                  title="حذف دائمی"
                  @click="promptDeleteComment(comment.id)"
                >
                  <Trash class="w-4 h-4" />
                </button>
              </div>
            </div>

            <!-- فرم ویرایش متن دیدگاه -->
            <div
              v-if="editTargetId === comment.id"
              class="mr-0 sm:mr-12 bg-stone-950/40 p-4 rounded-xl border border-stone-800 space-y-3"
            >
              <span class="text-[10px] font-bold text-stone-400 block">
                ویرایش متن دیدگاه:
              </span>
              <textarea
                v-model="editText"
                rows="3"
                class="w-full bg-stone-900 border border-stone-800 rounded-lg px-3 py-2 text-xs text-stone-200 focus:border-gold-500 outline-none resize-none leading-relaxed"
              />
              <div class="flex justify-end gap-2">
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-lg text-[10px] text-stone-400 hover:bg-stone-900 cursor-pointer"
                  @click="editTargetId = null"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  :disabled="activeCommentId === comment.id"
                  class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-black text-[10px] px-4 py-1.5 rounded-lg cursor-pointer flex items-center gap-1"
                  @click="handleSaveEdit(comment.id)"
                >
                  <Check class="w-3.5 h-3.5" />
                  <span>ذخیره تغییرات</span>
                </button>
              </div>
            </div>

            <p
              v-else
              class="text-xs text-stone-300 leading-relaxed pr-0 sm:pr-12"
            >
              {{ comment.commentText }}
            </p>

            <!-- فرم پاسخ به دیدگاه -->
            <form
              v-if="replyTargetId === comment.id"
              class="mr-0 sm:mr-12 bg-stone-950/40 p-4 rounded-xl border border-stone-800 space-y-3"
              @submit.prevent="handleReplySubmit(comment.id)"
            >
              <div
                class="flex items-center justify-between border-b border-stone-800 pb-2"
              >
                <span class="text-[10px] font-bold text-stone-400">
                  ثبت پاسخ به دیدگاه
                </span>
                <button
                  type="button"
                  class="text-stone-500 hover:text-stone-300 cursor-pointer"
                  @click="replyTargetId = null"
                >
                  <X class="w-4 h-4" />
                </button>
              </div>

              <div class="space-y-1">
                <label class="text-[10px] font-bold text-stone-400">
                  نام پاسخ‌دهنده:
                </label>
                <input
                  v-model="replyAdminName"
                  type="text"
                  class="w-full sm:w-64 bg-stone-900 border border-stone-800 rounded-lg px-3 py-1.5 text-xs text-stone-200 focus:border-gold-500 outline-none block"
                />
              </div>

              <div class="space-y-1">
                <label class="text-[10px] font-bold text-stone-400">
                  متن پاسخ شما:
                </label>
                <textarea
                  v-model="replyTexts[comment.id]"
                  rows="2"
                  placeholder="پاسخ خود را بنویسید..."
                  class="w-full bg-stone-900 border border-stone-800 rounded-lg px-3 py-1.5 text-xs text-stone-200 focus:border-gold-500 outline-none resize-none leading-relaxed"
                />
              </div>

              <div class="flex justify-end pt-1">
                <button
                  type="submit"
                  :disabled="activeCommentId === comment.id"
                  class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-black text-[10px] px-4 py-2 rounded-lg cursor-pointer transition-colors flex items-center gap-1"
                >
                  <Check class="w-3.5 h-3.5" />
                  <span>
                    {{
                      activeCommentId === comment.id
                        ? 'در حال ثبت...'
                        : 'ارسال نهایی پاسخ'
                    }}
                  </span>
                </button>
              </div>
            </form>

            <!-- پاسخ‌های زیرمجموعه با امکانات کامل مدیریتی -->
            <div
              v-if="comment.replies && comment.replies.length > 0"
              class="mr-4 sm:mr-12 pr-2.5 sm:pr-4 border-r border-stone-800 space-y-4 pt-3"
            >
              <div
                v-for="reply in comment.replies"
                :key="reply.id"
                class="space-y-2.5 mt-2 bg-stone-950/30 p-3.5 rounded-xl border border-stone-850"
              >
                <div
                  class="flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div class="flex items-center gap-2 flex-wrap">
                    <div
                      class="w-8 h-8 rounded-full bg-stone-850 flex items-center justify-center text-xs font-black text-gold-500 shrink-0"
                    >
                      {{ reply.firstName?.[0] || 'پ' }}
                    </div>
                    <span class="text-xs font-bold text-stone-200">
                      {{ reply.firstName }}
                    </span>
                    <BaseBadge :class="getCommentStatusMeta(reply.status).className">
                      {{ getCommentStatusMeta(reply.status).label }}
                    </BaseBadge>
                    <span class="text-[10px] text-stone-500 font-sans">
                      {{ formatPersianJalaliDate(reply.createdAt) }}
                    </span>
                  </div>

                  <div class="flex items-center gap-1.5 self-end sm:self-auto">
                    <button
                      v-if="reply.status !== 'approved'"
                      type="button"
                      aria-label="تایید انتشار پاسخ"
                      :disabled="activeCommentId === reply.id"
                      class="p-1.5 text-emerald-400 hover:bg-emerald-500/10 rounded-lg border border-stone-800 cursor-pointer"
                      title="تایید انتشار پاسخ"
                      @click="handleStatusChange(reply.id, 'approved')"
                    >
                      <Check class="w-3.5 h-3.5" />
                    </button>
                    <button
                      v-if="reply.status !== 'rejected'"
                      type="button"
                      aria-label="رد انتشار پاسخ"
                      :disabled="activeCommentId === reply.id"
                      class="p-1.5 text-amber-500 hover:bg-amber-500/10 rounded-lg border border-stone-800 cursor-pointer"
                      title="رد انتشار پاسخ"
                      @click="handleStatusChange(reply.id, 'rejected')"
                    >
                      <EyeOff class="w-3.5 h-3.5" />
                    </button>
                    <button
                      v-if="reply.status !== 'spam'"
                      type="button"
                      aria-label="اسپم کردن پاسخ"
                      :disabled="activeCommentId === reply.id"
                      class="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg border border-stone-800 cursor-pointer"
                      title="علامت‌گذاری پاسخ به عنوان اسپم"
                      @click="handleStatusChange(reply.id, 'spam')"
                    >
                      <ShieldAlert class="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="ویرایش پاسخ"
                      :disabled="activeCommentId === reply.id"
                      class="p-1.5 text-blue-400 hover:bg-blue-500/10 rounded-lg border border-stone-800 cursor-pointer"
                      title="ویرایش پاسخ"
                      @click="startEdit(reply)"
                    >
                      <Edit3 class="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="حذف پاسخ"
                      :disabled="activeCommentId === reply.id"
                      class="p-1.5 text-stone-400 hover:text-red-400 rounded-lg border border-stone-800 cursor-pointer"
                      title="حذف پاسخ"
                      @click="promptDeleteComment(reply.id)"
                    >
                      <Trash class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div
                  v-if="editTargetId === reply.id"
                  class="bg-stone-950/60 p-3 rounded-xl border border-stone-800 space-y-2.5"
                >
                  <textarea
                    v-model="editText"
                    rows="2"
                    class="w-full bg-stone-900 border border-stone-800 rounded-lg px-3 py-2 text-xs text-stone-200 focus:border-gold-500 outline-none resize-none leading-relaxed"
                  />
                  <div class="flex justify-end gap-2">
                    <button
                      type="button"
                      class="px-2.5 py-1 rounded-lg text-[10px] text-stone-400 hover:bg-stone-900 cursor-pointer"
                      @click="editTargetId = null"
                    >
                      انصراف
                    </button>
                    <button
                      type="button"
                      :disabled="activeCommentId === reply.id"
                      class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-black text-[10px] px-3 py-1 rounded-lg cursor-pointer flex items-center gap-1"
                      @click="handleSaveEdit(reply.id)"
                    >
                      <Check class="w-3 h-3" />
                      <span>ذخیره</span>
                    </button>
                  </div>
                </div>

                <p v-else class="text-xs text-stone-300 leading-relaxed">
                  {{ reply.commentText }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <BaseConfirmModal
          :open="Boolean(confirmDeleteCommentId)"
          title="حذف دائمی دیدگاه"
          description="آیا از حذف دائمی این دیدگاه اطمینان دارید؟ تمام پاسخ‌های زیرمجموعه آن نیز به‌صورت خودکار حذف خواهند شد."
          :is-loading="Boolean(activeCommentId)"
          @update:open="(val) => !val && (confirmDeleteCommentId = null)"
          @confirm="executeDeleteComment"
        />
      </div>
    </SectionErrorBoundary>
  </div>
</template>
