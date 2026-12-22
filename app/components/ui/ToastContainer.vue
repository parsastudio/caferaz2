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
            'pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border shadow-xl backdrop-blur-md text-xs font-bold',
            item.type === 'success'
              ? 'bg-stone-900/95 border-emerald-500/30 text-emerald-400'
              : item.type === 'error'
                ? 'bg-stone-900/95 border-red-500/30 text-red-400'
                : 'bg-stone-900/95 border-gold-500/30 text-gold-400',
          ]"
        >
          <div class="flex items-center gap-2.5">
            <CheckCircle2
              v-if="item.type === 'success'"
              class="w-4 h-4 shrink-0 text-emerald-400"
            />
            <AlertCircle
              v-else-if="item.type === 'error'"
              class="w-4 h-4 shrink-0 text-red-400"
            />
            <Info v-else class="w-4 h-4 shrink-0 text-gold-400" />
            <span class="leading-relaxed text-stone-100">{{ item.message }}</span>
          </div>
          <button
            type="button"
            aria-label="بستن پیام"
            class="p-1 text-stone-400 hover:text-stone-200 cursor-pointer shrink-0"
            @click="remove(item.id)"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
