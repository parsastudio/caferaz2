<script setup lang="ts">
interface Props {
  class?: string;
}

const props = withDefaults(defineProps<Props>(), {
  class: '',
});
</script>

<template>
  <div :class="cn('skeleton-shimmer rounded-lg', props.class)" />
</template>
