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
    class="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px]"
  >
    {{ props.labels.completed }}
  </BaseBadge>
  <BaseBadge
    v-else-if="props.status === 'pending'"
    class="bg-gold-500/10 text-gold-500 border-gold-500/20 text-[10px] animate-pulse"
  >
    {{ props.labels.pending }}
  </BaseBadge>
  <BaseBadge
    v-else-if="props.status === 'unreviewed'"
    class="bg-red-500/10 text-red-400 border-red-500/20 text-[10px] animate-pulse"
  >
    {{ props.labels.unreviewed }}
  </BaseBadge>
  <BaseBadge
    v-else
    class="bg-stone-500/10 text-stone-400 border-stone-500/20 text-[10px]"
  >
    {{ props.labels.cancelled }}
  </BaseBadge>
</template>
