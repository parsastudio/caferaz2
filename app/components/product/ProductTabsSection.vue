<script setup lang="ts">
import { Star, Plus, Clock } from 'lucide-vue-next';

interface Props {
  description: string;
  comments: CommentDto[];
  productCopy: SiteProductContent;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: 'openNewComment'): void;
  (e: 'openReplyComment', parentId: string): void;
}>();

const activeTab = ref<'comments' | 'description'>('comments');

const ratingBreakdown = computed(() => {
  const rated = props.comments.filter(
    (c) =>
      typeof c.rating === 'number' &&
      c.rating >= 1 &&
      c.rating <= 5 &&
      !c.isPending,
  );
  const count = rated.length;
  const average =
    count > 0
      ? Number(
          (
            rated.reduce((sum, c) => sum + (c.rating ?? 0), 0) / count
          ).toFixed(1),
        )
      : 0;
  const rows = [5, 4, 3, 2, 1].map((star) => {
    const matches = rated.filter((c) => c.rating === star).length;
    return {
      star,
      matches,
      pct: count > 0 ? Math.round((matches / count) * 100) : 0,
    };
  });
  return { count, average, rows };
});
</script>

<template>
  <section class="mt-16 sm:mt-24 text-right" dir="rtl">
    <div
      role="tablist"
      class="flex items-center gap-8 border-b border-hairline mb-8 sm:mb-10"
    >
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'comments'"
        :class="[
          'relative pb-3.5 text-sm transition-colors cursor-pointer',
          activeTab === 'comments'
            ? 'text-ink font-bold'
            : 'text-ink-muted hover:text-ink-soft font-medium',
        ]"
        @click="activeTab = 'comments'"
      >
        <span>
          {{ productCopy.commentsTabLabel }}
          <span class="text-xs text-ink-muted mr-1 tabular-nums">
            ({{ toPersianDigits(comments.length) }})
          </span>
        </span>
        <span
          v-if="activeTab === 'comments'"
          class="absolute inset-x-0 bottom-0 h-[2px] bg-brass"
        />
      </button>

      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'description'"
        :class="[
          'relative pb-3.5 text-sm transition-colors cursor-pointer',
          activeTab === 'description'
            ? 'text-ink font-bold'
            : 'text-ink-muted hover:text-ink-soft font-medium',
        ]"
        @click="activeTab = 'description'"
      >
        <span>{{ productCopy.descriptionTabLabel }}</span>
        <span
          v-if="activeTab === 'description'"
          class="absolute inset-x-0 bottom-0 h-[2px] bg-brass"
        />
      </button>
    </div>

    <div
      v-if="activeTab === 'comments'"
      role="tabpanel"
      class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start"
    >
      <aside class="lg:col-span-4 space-y-6">
        <div class="space-y-1.5">
          <h3 class="text-lg font-bold text-ink">
            {{ productCopy.commentsSectionTitle }}
          </h3>
          <p class="text-xs text-ink-muted leading-6">
            تجربه واقعی خریداران پس از دم‌آوری قهوه‌های کافه راز.
          </p>
        </div>

        <div v-if="ratingBreakdown.count > 0" class="space-y-4 pt-2 border-t border-hairline">
          <div class="flex items-baseline gap-3">
            <span class="text-4xl font-black text-ink tabular-nums">
              {{ toPersianDigits(String(ratingBreakdown.average).replace('.', '٫')) }}
            </span>
            <div class="space-y-0.5 text-xs text-ink-muted">
              <div class="inline-flex items-center gap-0.5 text-brass">
                <Star
                  v-for="s in 5"
                  :key="s"
                  :class="[
                    'w-3.5 h-3.5',
                    s <= Math.round(ratingBreakdown.average)
                      ? 'fill-brass text-brass'
                      : 'text-hairline-strong',
                  ]"
                />
              </div>
              <p class="tabular-nums">
                از میان {{ toPersianDigits(ratingBreakdown.count) }} دیدگاه ثبت‌شده
              </p>
            </div>
          </div>

          <div class="space-y-2">
            <div
              v-for="row in ratingBreakdown.rows"
              :key="row.star"
              class="flex items-center gap-3 text-[11px] tabular-nums"
            >
              <span class="w-4 text-ink-muted shrink-0">{{ toPersianDigits(row.star) }}</span>
              <div class="flex-1 h-[3px] bg-hairline overflow-hidden">
                <div
                  :style="{ width: `${row.pct}%` }"
                  class="h-full bg-brass transition-all duration-300"
                />
              </div>
              <span class="w-6 text-left text-ink-muted shrink-0">
                {{ toPersianDigits(row.matches) }}
              </span>
            </div>
          </div>
        </div>

        <BaseButton
          variant="outline"
          size="default"
          class="w-full sm:w-auto"
          @click="emit('openNewComment')"
        >
          <Plus class="w-4 h-4 ml-1" />
          <span>{{ productCopy.newCommentButton }}</span>
        </BaseButton>
      </aside>

      <div class="lg:col-span-8">
        <div v-if="comments.length > 0" class="divide-y divide-hairline">
          <article
            v-for="comment in comments"
            :key="comment.id"
            class="py-6 first:pt-0 space-y-3"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2.5">
                <span class="text-sm font-bold text-ink">
                  {{ comment.firstName }}
                </span>
                <span
                  v-if="comment.rating"
                  class="inline-flex items-center gap-1 text-xs font-semibold text-brass tabular-nums"
                >
                  <Star class="w-3 h-3 fill-brass text-brass" />
                  {{ toPersianDigits(comment.rating) }}
                </span>
                <span
                  v-if="comment.isPending"
                  class="text-[11px] text-brass inline-flex items-center gap-1"
                >
                  <Clock class="w-3 h-3" />
                  {{ productCopy.pendingCommentBadge }}
                </span>
              </div>

              <span class="text-[11px] text-ink-muted tabular-nums">
                {{ formatPersianJalaliDate(comment.createdAt) }}
              </span>
            </div>

            <p class="text-sm text-ink-soft leading-7">
              {{ comment.commentText }}
            </p>

            <button
              type="button"
              class="text-xs text-ink-muted hover:text-brass transition-colors font-medium cursor-pointer"
              @click="emit('openReplyComment', comment.id)"
            >
              {{ productCopy.replyButtonText }}
            </button>

            <div
              v-if="comment.replies && comment.replies.length > 0"
              class="mr-4 pr-5 border-r border-hairline-strong space-y-5 mt-4"
            >
              <div
                v-for="reply in comment.replies"
                :key="reply.id"
                class="space-y-1.5"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-bold text-ink">
                      {{ reply.firstName }}
                    </span>
                    <span
                      v-if="reply.isPending"
                      class="text-[10px] text-brass inline-flex items-center gap-1"
                    >
                      <Clock class="w-2.5 h-2.5" />
                      {{ productCopy.pendingCommentBadge }}
                    </span>
                  </div>
                  <span class="text-[11px] text-ink-muted tabular-nums">
                    {{ formatPersianJalaliDate(reply.createdAt) }}
                  </span>
                </div>
                <p class="text-xs text-ink-soft leading-6">
                  {{ reply.commentText }}
                </p>
                <button
                  type="button"
                  class="text-[11px] text-ink-muted hover:text-brass transition-colors cursor-pointer"
                  @click="emit('openReplyComment', comment.id)"
                >
                  {{ productCopy.replyButtonText }}
                </button>
              </div>
            </div>
          </article>
        </div>

        <div v-else class="py-16 text-center border-y border-hairline">
          <p class="text-sm text-ink-muted">
            {{ productCopy.emptyCommentsText }}
          </p>
        </div>
      </div>
    </div>

    <div
      v-else
      role="tabpanel"
      class="max-w-3xl text-ink-soft leading-8 text-sm"
    >
      <p>{{ description || productCopy.noDescriptionText }}</p>
    </div>
  </section>
</template>
