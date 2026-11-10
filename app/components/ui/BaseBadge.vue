<script setup lang="ts">
import { cn } from '~/core/normalizers';

interface Props {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'ghost';
  class?: string;
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'default',
  class: '',
});

const variantClasses: Record<NonNullable<Props['variant']>, string> = {
  default: 'bg-primary text-primary-foreground',
  secondary: 'bg-secondary text-secondary-foreground',
  destructive: 'bg-destructive/10 text-destructive',
  outline: 'border-border text-foreground',
  ghost: 'hover:bg-muted hover:text-muted-foreground',
};

const computedClass = computed(() =>
  cn(
    'inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2.5 py-0.5 text-xs font-bold whitespace-nowrap transition-all',
    variantClasses[props.variant],
    props.class,
  ),
);
</script>

<template>
  <span :class="computedClass">
    <slot />
  </span>
</template>
