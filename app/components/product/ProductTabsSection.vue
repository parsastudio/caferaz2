<script setup lang="ts">
import { MessageSquare, Star, Plus, Clock } from 'lucide-vue-next';
import { toPersianDigits } from '~/core/normalizers';
import { formatGregorianToJalaliString } from '~/core/jalali';
import type { CommentDto } from '~/domain/comment.schema';
import type { SiteProductContent } from '~/domain/content.schema';

interface Props {
  description: string;
  comments: CommentDto[];
  productCopy: SiteProductContent;
}

defineProps<Props>();

const emit = defineEmits<{
  (e: 'openNewComment'): void;
  (e: 'openReplyComment', parentId: string): void;
}>();

const activeTab = ref<'comments' | 'description'>('comments');

function formatCommentDate(isoStr: string): string {
  return toPersianDigits(formatGregorianToJalaliString(isoStr));
}
</script>

<template>
  <div
    class="mt-10 sm:mt-16 border-t border-stone-800/80 pt-6 sm:pt-10 text-right"
    dir="rtl"
  >
    <div
      class="bg-stone-900 border border-stone-800 p-1 rounded-xl mb-6 sm:mb-8 flex w-full max-w-md gap-1"
    >
      <button
        type="button"
        :class="[
          'flex-1 flex items-center justify-center gap-2 cursor-pointer py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold transition-all',
          activeTab === 'comments'
            ? 'bg-stone-950 text-gold-400 shadow-sm'
            : 'text-stone-400 hover:text-stone-200',
        ]"
        @click="activeTab = 'comments'"
      >
        <MessageSquare class="w-4 h-4" />
        {{ productCopy.commentsTabLabel }} ({{
          toPersianDigits(comments.length)
        }})
      </button>
      <button
        type="button"
        :class="[
          'flex-1 flex items-center justify-center gap-2 cursor-pointer py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold transition-all',
          activeTab === 'description'
            ? 'bg-stone-950 text-gold-400 shadow-sm'
            : 'text-stone-400 hover:text-stone-200',
        ]"
        @click="activeTab = 'description'"
      >
        {{ productCopy.descriptionTabLabel }}
      </button>
    </div>

    <div v-if="activeTab === 'comments'" class="space-y-6 w-full text-right">
      <div class="flex flex-row items-center justify-between w-full">
        <h3 class="text-lg font-black text-stone-200">
          {{ productCopy.commentsSectionTitle }}
        </h3>
        <BaseButton
          class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-bold"
          @click="emit('openNewComment')"
        >
          <Plus class="w-4 h-4 ml-1.5" />
          {{ productCopy.newCommentButton }}
        </BaseButton>
      </div>

      <div
        v-if="comments.length > 0"
        class="divide-y divide-stone-800/80 bg-stone-900/20 p-4 sm:p-6 rounded-2xl border border-stone-900/60 text-right"
      >
        <div
          v-for="comment in comments"
          :key="comment.id"
          class="py-4 sm:py-5 space-y-2.5 sm:space-y-3 text-right"
        >
          <div class="flex flex-wrap items-center justify-between gap-2 w-full">
            <div class="flex items-center gap-2 sm:gap-2.5">
              <div
                class="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-stone-800 border border-stone-700/60 flex items-center justify-center text-xs font-black text-gold-500 shrink-0"
              >
                {{ comment.firstName[0] || 'ک' }}
              </div>
              <div class="flex flex-col">
                <span
                  class="font-bold text-stone-200 text-xs sm:text-sm flex items-center gap-1.5"
                >
                  {{ comment.firstName }}
                  <span
                    v-if="comment.isPending"
                    class="text-[9px] sm:text-[10px] bg-gold-500/10 border border-gold-500/20 text-gold-500 px-1.5 py-0.5 rounded-full flex items-center gap-0.5"
                  >
                    <Clock class="w-2.5 h-2.5" />
                    {{ productCopy.pendingCommentBadge }}
                  </span>
                </span>
              </div>
              <div
                v-if="comment.rating"
                class="flex items-center gap-1 bg-gold-500/10 border border-gold-500/25 text-gold-400 px-1.5 py-0.5 rounded-lg text-[10px] sm:text-xs font-bold"
              >
                <Star class="w-3 h-3 fill-gold-500 text-gold-500" />
                <span>{{ toPersianDigits(comment.rating) }}</span>
              </div>
            </div>
            <span class="text-[11px] text-stone-500 font-sans">
              {{ formatCommentDate(comment.createdAt) }}
            </span>
          </div>

          <p
            class="text-xs sm:text-sm text-stone-300 pr-0 sm:pr-11 leading-relaxed text-right"
          >
            {{ comment.commentText }}
          </p>

          <div class="pr-0 sm:pr-11">
            <button
              type="button"
              class="text-xs text-gold-500 hover:text-gold-400 hover:underline transition-colors font-bold cursor-pointer"
              @click="emit('openReplyComment', comment.id)"
            >
              {{ productCopy.replyButtonText }}
            </button>
          </div>

          <div
            v-if="comment.replies && comment.replies.length > 0"
            class="mr-6 sm:mr-9 pr-4 border-r border-stone-800/80 space-y-3 mt-4"
          >
            <div
              v-for="reply in comment.replies"
              :key="reply.id"
              class="py-3 space-y-2 text-right"
            >
              <div
                class="flex flex-wrap items-center justify-between gap-2 w-full"
              >
                <div class="flex items-center gap-2">
                  <div
                    class="w-7 h-7 rounded-full bg-stone-850 border border-stone-700/60 flex items-center justify-center text-xs font-black text-gold-500 shrink-0"
                  >
                    {{ reply.firstName[0] || 'پ' }}
                  </div>
                  <span
                    class="font-bold text-stone-200 text-xs flex items-center gap-1.5"
                  >
                    {{ reply.firstName }}
                    <span
                      v-if="reply.isPending"
                      class="text-[9px] bg-gold-500/10 border border-gold-500/20 text-gold-500 px-1.5 py-0.5 rounded-full flex items-center gap-0.5"
                    >
                      <Clock class="w-2.5 h-2.5" />
                      {{ productCopy.pendingCommentBadge }}
                    </span>
                  </span>
                </div>
                <span class="text-[10px] text-stone-500 font-sans">
                  {{ formatCommentDate(reply.createdAt) }}
                </span>
              </div>
              <p class="text-xs text-stone-300 pr-0 sm:pr-9 leading-relaxed">
                {{ reply.commentText }}
              </p>
              <div class="pr-0 sm:pr-9">
                <button
                  type="button"
                  class="text-xs text-gold-500 hover:text-gold-400 hover:underline transition-colors font-bold cursor-pointer"
                  @click="emit('openReplyComment', comment.id)"
                >
                  {{ productCopy.replyButtonText }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        v-else
        class="text-center py-12 bg-stone-900/20 rounded-2xl border border-dashed border-stone-800"
      >
        <p class="text-sm text-stone-500">
          {{ productCopy.emptyCommentsText }}
        </p>
      </div>
    </div>

    <div
      v-else
      class="bg-stone-900/20 p-6 rounded-2xl border border-stone-900/60 text-stone-300 leading-relaxed text-sm w-full text-right"
    >
      <p>{{ description || productCopy.noDescriptionText }}</p>
    </div>
  </div>
</template>
