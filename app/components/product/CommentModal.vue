<script setup lang="ts">
import { MessageSquare, Star, Loader2 } from 'lucide-vue-next';

interface Props {
  replyParentId: string | null;
  isSubmitting: boolean;
  submitError: string | null;
  submitSuccessMessage: string | null;
  productCopy: SiteProductContent;
  defaultName?: string;
  defaultPhone?: string;
}

const props = withDefaults(defineProps<Props>(), {
  defaultName: '',
  defaultPhone: '',
});

const open = defineModel<boolean>('open', { required: true });

const emit = defineEmits<{
  (e: 'submit', values: CommentFormValues): void;
  (e: 'dismissSuccess'): void;
}>();

const firstName = ref(props.defaultName);
const phone = ref(props.defaultPhone);
const rating = ref(5);
const commentText = ref('');
const fieldErrors = ref<Record<string, string>>({});

function resetFields() {
  firstName.value = props.defaultName;
  phone.value = props.defaultPhone;
  rating.value = 5;
  commentText.value = '';
  fieldErrors.value = {};
}

watch(open, (isOpen) => {
  if (isOpen) {
    if (!firstName.value && props.defaultName) firstName.value = props.defaultName;
    if (!phone.value && props.defaultPhone) phone.value = props.defaultPhone;
  }
});

watch(
  () => props.submitSuccessMessage,
  (msg) => {
    if (msg) {
      resetFields();
    }
  },
);

function handleFormSubmit() {
  if (props.isSubmitting) return;
  fieldErrors.value = {};

  const parsed = CommentFormValuesSchema.safeParse({
    firstName: firstName.value,
    phone: phone.value || undefined,
    rating: props.replyParentId ? null : rating.value,
    commentText: commentText.value,
  });

  if (!parsed.success) {
    const errors: Record<string, string> = {};
    parsed.error.issues.forEach((issue) => {
      const key = String(issue.path[0] || '');
      if (key && !errors[key]) {
        errors[key] = issue.message;
      }
    });
    fieldErrors.value = errors;
    return;
  }

  emit('submit', parsed.data);
}

function handleClose() {
  resetFields();
  emit('dismissSuccess');
  open.value = false;
}
</script>

<template>
  <BaseModal
    :open="open"
    :prevent-close="isSubmitting"
    max-width-class="sm:max-w-lg md:max-w-xl"
    @update:open="handleClose"
  >
    <div class="space-y-2 text-right">
      <h3
        class="text-lg md:text-xl font-bold text-gold-500 flex items-center gap-2"
      >
        <MessageSquare class="w-5 h-5 md:w-6 md:h-6" />
        {{
          replyParentId
            ? productCopy.replyCommentModalTitle
            : productCopy.newCommentModalTitle
        }}
      </h3>
      <p class="text-xs md:text-sm text-stone-400">
        {{ productCopy.commentModalDesc }}
      </p>
    </div>

    <div
      v-if="submitSuccessMessage"
      class="text-center py-6 space-y-4 mt-2"
    >
      <div
        class="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto text-xl font-bold"
      >
        ✓
      </div>
      <p class="text-sm font-bold text-emerald-400">
        {{ submitSuccessMessage || productCopy.commentSuccessNotice }}
      </p>
      <BaseButton
        class="w-full bg-stone-800 hover:bg-stone-700 text-stone-100 font-bold py-2.5 rounded-xl"
        @click="handleClose"
      >
        {{ productCopy.commentSuccessDismiss }}
      </BaseButton>
    </div>

    <form
      v-else
      class="space-y-4 mt-4"
      dir="rtl"
      @submit.prevent="handleFormSubmit"
    >
      <div class="space-y-1.5 text-right">
        <label class="text-xs md:text-sm font-bold text-stone-300">
          {{ productCopy.commentNameLabel }}
          <span class="text-red-500">*</span>
        </label>
        <input
          v-model="firstName"
          type="text"
          :disabled="isSubmitting"
          :placeholder="productCopy.commentNamePlaceholder"
          :class="[
            'w-full bg-stone-950 border focus:ring-1 rounded-xl px-3 py-2.5 text-sm text-stone-100 outline-none transition-all text-right',
            fieldErrors.firstName
              ? 'border-destructive/60 focus:border-destructive'
              : 'border-stone-800 focus:border-gold-500 focus:ring-gold-500',
          ]"
        />
        <p
          v-if="fieldErrors.firstName"
          class="text-[10px] text-destructive font-bold mt-1"
        >
          {{ fieldErrors.firstName }}
        </p>
      </div>

      <div class="space-y-1.5 text-right">
        <label class="text-xs md:text-sm font-bold text-stone-300">
          {{ productCopy.commentPhoneLabel }}
        </label>
        <input
          v-model="phone"
          type="tel"
          dir="ltr"
          :disabled="isSubmitting"
          :placeholder="productCopy.commentPhonePlaceholder"
          :class="[
            'w-full bg-stone-950 border focus:ring-1 rounded-xl px-3 py-2.5 text-sm text-stone-100 outline-none transition-all text-left font-sans',
            fieldErrors.phone
              ? 'border-destructive/60 focus:border-destructive'
              : 'border-stone-800 focus:border-gold-500 focus:ring-gold-500',
          ]"
        />
        <p
          v-if="fieldErrors.phone"
          class="text-[10px] text-destructive font-bold mt-1"
        >
          {{ fieldErrors.phone }}
        </p>
      </div>

      <div
        v-if="!replyParentId"
        class="space-y-1.5 text-right bg-stone-950/40 p-4 rounded-xl border border-stone-800/50"
      >
        <label class="text-xs md:text-sm font-bold text-stone-300 block mb-2">
          {{ productCopy.commentRatingLabel }}
        </label>
        <div class="flex items-center gap-2.5">
          <button
            v-for="star in [1, 2, 3, 4, 5]"
            :key="star"
            type="button"
            :disabled="isSubmitting"
            :aria-label="`امتیاز ${star} از ۵`"
            :aria-pressed="rating === star"
            class="transition-transform active:scale-90 hover:scale-110 cursor-pointer focus:outline-none"
            @click="rating = star"
          >
            <Star
              :class="[
                'w-8 h-8 md:w-9 md:h-9 transition-colors',
                star <= rating
                  ? 'fill-gold-500 text-gold-500'
                  : 'text-stone-700 hover:text-stone-500',
              ]"
            />
          </button>
        </div>
      </div>

      <div class="space-y-1.5 text-right">
        <label class="text-xs md:text-sm font-bold text-stone-300">
          {{ productCopy.commentTextLabel }}
          <span class="text-red-500">*</span>
        </label>
        <textarea
          v-model="commentText"
          rows="4"
          :disabled="isSubmitting"
          :placeholder="productCopy.commentTextPlaceholder"
          :class="[
            'w-full bg-stone-950 border focus:ring-1 rounded-xl px-3 py-2.5 text-sm text-stone-100 outline-none transition-all resize-none text-right leading-relaxed',
            fieldErrors.commentText
              ? 'border-destructive/60 focus:border-destructive'
              : 'border-stone-800 focus:border-gold-500 focus:ring-gold-500',
          ]"
        />
        <p
          v-if="fieldErrors.commentText"
          class="text-[10px] text-destructive font-bold mt-1"
        >
          {{ fieldErrors.commentText }}
        </p>
      </div>

      <div
        v-if="submitError"
        class="text-xs text-red-400 bg-red-500/10 border border-red-500/20 p-3 rounded-xl text-right"
      >
        {{ submitError }}
      </div>

      <div class="border-t border-stone-800 pt-4 mt-2 flex justify-end gap-2">
        <BaseButton
          type="button"
          variant="ghost"
          :disabled="isSubmitting"
          class="text-stone-400 hover:text-stone-200"
          @click="handleClose"
        >
          {{ productCopy.commentCancelButton }}
        </BaseButton>
        <BaseButton
          type="submit"
          :disabled="isSubmitting"
          class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-bold px-5 py-2.5 rounded-xl flex items-center gap-1.5"
        >
          <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin" />
          <span>
            {{
              isSubmitting
                ? productCopy.commentSubmittingButton
                : productCopy.commentSubmitButton
            }}
          </span>
        </BaseButton>
      </div>
    </form>
  </BaseModal>
</template>
