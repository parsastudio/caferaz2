<script setup lang="ts">
import type { ClassValue } from 'clsx';

interface Props {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'ghost';
  class?: ClassValue;
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'default',
  class: '',
});

const variantClasses: Record<NonNullable<Props['variant']>, string> = {
  default: 'bg-brass text-primary-foreground border-transparent',
  secondary: 'bg-surface-elevated text-ink-soft border-hairline',
  destructive: 'bg-destructive/10 text-destructive border-destructive/20',
  outline: 'border-hairline-strong text-ink-soft bg-transparent',
  ghost: 'bg-transparent text-ink-muted border-transparent',
};

const computedClass = computed(() =>
  cn(
    'inline-flex min-h-5 w-fit shrink-0 items-center justify-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap transition-colors',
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
