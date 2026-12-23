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
  default:
    'bg-brass text-primary-foreground hover:bg-brass-hover border-transparent',
  outline:
    'border-hairline-strong bg-transparent text-ink hover:bg-surface-elevated hover:border-ink-muted/40',
  secondary:
    'border-hairline bg-surface-elevated text-ink hover:bg-surface-elevated/80',
  ghost:
    'border-transparent bg-transparent text-ink-soft hover:bg-surface-elevated/70 hover:text-ink',
  destructive:
    'bg-destructive/10 text-destructive hover:bg-destructive/20 border-destructive/25',
  link: 'border-transparent text-brass underline-offset-4 hover:underline px-0 min-h-0',
};

const sizeClasses: Record<NonNullable<Props['size']>, string> = {
  default: 'min-h-10 gap-1.5 px-4 py-2 text-sm',
  xs: 'min-h-6 gap-1 rounded-md px-2 text-[11px]',
  sm: 'min-h-8 gap-1.5 rounded-md px-3 text-xs',
  lg: 'min-h-12 gap-2 px-6 text-sm',
  icon: 'size-9 rounded-lg',
  'icon-sm': 'size-8 rounded-md',
};

const computedClass = computed(() =>
  cn(
    'inline-flex shrink-0 items-center justify-center rounded-lg border font-bold whitespace-nowrap transition-colors duration-150 outline-none select-none cursor-pointer focus-visible:ring-2 focus-visible:ring-ring/40 active:translate-y-px disabled:pointer-events-none disabled:opacity-45',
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
