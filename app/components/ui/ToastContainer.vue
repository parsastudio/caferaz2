<script setup lang="ts">
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-vue-next';

const { toasts, remove } = useToast();
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed bottom-24 lg:bottom-4 left-4 z-[9999] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      role="status"
      aria-live="polite"
      dir="rtl"
    >
      <TransitionGroup name="fade">
        <div
          v-for="item in toasts"
          :key="item.id"
          :class="[
            'pointer-events-auto flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-surface-elevated/95 border border-hairline-strong border-r-2 shadow-lg shadow-black/35 backdrop-blur-md text-xs',
            item.type === 'success'
              ? 'border-r-emerald-400'
              : item.type === 'error'
                ? 'border-r-destructive'
                : 'border-r-brass',
          ]"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <CheckCircle2
              v-if="item.type === 'success'"
              class="w-4 h-4 shrink-0 text-emerald-400"
            />
            <AlertCircle
              v-else-if="item.type === 'error'"
              class="w-4 h-4 shrink-0 text-destructive"
            />
            <Info v-else class="w-4 h-4 shrink-0 text-brass" />
            <span class="leading-relaxed text-ink font-medium">{{ item.message }}</span>
          </div>
          <button
            type="button"
            aria-label="بستن پیام"
            class="p-1 text-ink-muted hover:text-ink transition-colors cursor-pointer shrink-0"
            @click="remove(item.id)"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
