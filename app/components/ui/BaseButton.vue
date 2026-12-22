<script setup lang="ts">
import type { ClassValue } from 'clsx';

interface Props {
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive' | 'link';
  size?: 'default' | 'xs' | 'sm' | 'lg' | 'icon' | 'icon-sm';
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  class?: ClassValue;
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'default',
  size: 'default',
  type: 'button',
  disabled: false,
  class: '',
});

const variantClasses: Record<NonNullable<Props['variant']>, string> = {
  default: 'bg-primary text-primary-foreground hover:bg-primary/85',
  outline:
    'border-border bg-background hover:bg-muted hover:text-foreground',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
  ghost: 'hover:bg-muted hover:text-foreground',
  destructive:
    'bg-destructive/10 text-destructive hover:bg-destructive/20 border-destructive/20',
  link: 'text-primary underline-offset-4 hover:underline',
};

const sizeClasses: Record<NonNullable<Props['size']>, string> = {
  default: 'min-h-9 gap-1.5 px-3.5 py-2',
  xs: 'min-h-6 gap-1 rounded-md px-2 text-xs',
  sm: 'min-h-8 gap-1 rounded-lg px-3 text-xs',
  lg: 'min-h-11 gap-2 px-5 text-sm',
  icon: 'size-9',
  'icon-sm': 'size-8 rounded-lg',
};

const computedClass = computed(() =>
  cn(
    'inline-flex shrink-0 items-center justify-center rounded-xl border border-transparent text-sm font-bold whitespace-nowrap transition-all outline-none select-none cursor-pointer focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px disabled:pointer-events-none disabled:opacity-50',
    variantClasses[props.variant],
    sizeClasses[props.size],
    props.class,
  ),
);
</script>

<template>
  <button :type="type" :disabled="disabled" :class="computedClass">
    <slot />
  </button>
</template>
