<script setup lang="ts">
interface Props {
  status: OrderStatus;
  labels?: {
    completed: string;
    pending: string;
    unreviewed: string;
    cancelled: string;
  };
}

const props = withDefaults(defineProps<Props>(), {
  labels: () => ({
    completed: 'تکمیل شده',
    pending: 'در حال انجام',
    unreviewed: 'بررسی نشده',
    cancelled: 'لغو شده',
  }),
});
</script>

<template>
  <BaseBadge
    v-if="props.status === 'completed'"
    class="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[11px]"
  >
    <span class="size-1.5 rounded-full bg-emerald-400" />
    {{ props.labels.completed }}
  </BaseBadge>
  <BaseBadge
    v-else-if="props.status === 'pending'"
    class="bg-brass/10 text-brass border-brass/25 text-[11px]"
  >
    <span class="size-1.5 rounded-full bg-brass" />
    {{ props.labels.pending }}
  </BaseBadge>
  <BaseBadge
    v-else-if="props.status === 'unreviewed'"
    class="bg-destructive/10 text-destructive border-destructive/25 text-[11px]"
  >
    <span class="size-1.5 rounded-full bg-destructive" />
    {{ props.labels.unreviewed }}
  </BaseBadge>
  <BaseBadge
    v-else
    class="bg-surface-elevated text-ink-muted border-hairline text-[11px]"
  >
    <span class="size-1.5 rounded-full bg-ink-muted" />
    {{ props.labels.cancelled }}
  </BaseBadge>
</template>
