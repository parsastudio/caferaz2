<script setup lang="ts">
import { cn } from '~/core/normalizers';

interface Props {
  class?: string;
}

const props = withDefaults(defineProps<Props>(), {
  class: '',
});
</script>

<template>
  <div :class="cn('animate-pulse rounded-xl bg-stone-900/70', props.class)" />
</template>
