<script setup lang="ts">
import { Calendar, X } from 'lucide-vue-next';

interface Props {
  label?: string;
  optionalLabel?: string;
  disabled?: boolean;
  error?: string;
}

const props = withDefaults(defineProps<Props>(), {
  label: 'تاریخ تولد',
  optionalLabel: 'اختیاری',
  disabled: false,
  error: '',
});

const modelValue = defineModel<string>({ default: '' });

const currentJalaliYear = computed(() => {
  const parts = getTehranTodayString().split('-').map((p) => parseInt(p, 10));
  return toJalaali(parts[0] || 2026, parts[1] || 1, parts[2] || 1).jy;
});

const years = computed(() => {
  const maxYear = currentJalaliYear.value - 5;
  const minYear = 1310;
  const list: number[] = [];
  for (let y = maxYear; y >= minYear; y -= 1) {
    list.push(y);
  }
  return list;
});

const selectedYear = ref<string>('');
const selectedMonth = ref<string>('');
const selectedDay = ref<string>('');

function parseModelIntoParts(val: string) {
  if (!val || !val.trim()) {
    selectedYear.value = '';
    selectedMonth.value = '';
    selectedDay.value = '';
    return;
  }
  const clean = toEnglishDigits(val.trim());
  const match = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (!match) return;
  selectedYear.value = match[1]!;
  selectedMonth.value = String(parseInt(match[2]!, 10));
  selectedDay.value = String(parseInt(match[3]!, 10));
}

watch(
  () => modelValue.value,
  (next) => {
    const formatted =
      selectedYear.value && selectedMonth.value && selectedDay.value
        ? `${selectedYear.value}/${String(selectedMonth.value).padStart(2, '0')}/${String(selectedDay.value).padStart(2, '0')}`
        : '';
    if (next !== formatted) {
      parseModelIntoParts(next);
    }
  },
  { immediate: true },
);

const maxDaysInMonth = computed(() => {
  const m = parseInt(selectedMonth.value, 10);
  if (!m || m < 1 || m > 12) return 31;
  const y = parseInt(selectedYear.value, 10) || 1380;
  return getJalaliMonthLength(y, m);
});

const days = computed(() =>
  Array.from({ length: maxDaysInMonth.value }, (_, i) => i + 1),
);

const isPartialSelection = computed(() => {
  const count = [selectedYear.value, selectedMonth.value, selectedDay.value].filter(
    Boolean,
  ).length;
  return count > 0 && count < 3;
});

const formattedDisplay = computed(() => {
  if (!selectedYear.value || !selectedMonth.value || !selectedDay.value) return '';
  const monthIdx = parseInt(selectedMonth.value, 10) - 1;
  const monthName = JALALI_MONTH_NAMES[monthIdx] ?? '';
  return `${toPersianDigits(selectedDay.value)} ${monthName} ${toPersianDigits(selectedYear.value)}`;
});

function syncModelValue() {
  if (selectedDay.value) {
    const dayNum = parseInt(selectedDay.value, 10);
    if (dayNum > maxDaysInMonth.value) {
      selectedDay.value = String(maxDaysInMonth.value);
    }
  }

  if (selectedYear.value && selectedMonth.value && selectedDay.value) {
    const mm = String(selectedMonth.value).padStart(2, '0');
    const dd = String(selectedDay.value).padStart(2, '0');
    modelValue.value = `${selectedYear.value}/${mm}/${dd}`;
  } else if (!selectedYear.value && !selectedMonth.value && !selectedDay.value) {
    modelValue.value = '';
  } else {
    modelValue.value = '';
  }
}

function clearSelection() {
  selectedYear.value = '';
  selectedMonth.value = '';
  selectedDay.value = '';
  modelValue.value = '';
}
</script>

<template>
  <div class="space-y-1.5 text-right" dir="rtl">
    <div class="flex items-center justify-between gap-2">
      <label class="text-xs font-semibold text-ink-soft inline-flex items-center gap-1.5">
        <Calendar class="w-3.5 h-3.5 text-ink-muted" :stroke-width="1.6" />
        <span>{{ props.label }}</span>
        <span class="text-[10px] font-medium text-ink-muted">
          ({{ props.optionalLabel }})
        </span>
      </label>

      <button
        v-if="selectedYear || selectedMonth || selectedDay"
        type="button"
        :disabled="props.disabled"
        class="text-[10px] text-ink-muted hover:text-destructive inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-45"
        @click="clearSelection"
      >
        <X class="w-3 h-3" />
        <span>پاک کردن</span>
      </button>
    </div>

    <div
      :class="[
        'p-2 rounded-xl border bg-surface-sunken transition-colors',
        props.error
          ? 'border-destructive/60'
          : formattedDisplay
            ? 'border-brass/50'
            : 'border-hairline-strong',
      ]"
    >
      <div class="grid grid-cols-3 gap-2">
        <select
          v-model="selectedDay"
          aria-label="روز تولد"
          :disabled="props.disabled"
          class="bg-surface border border-hairline focus:border-brass rounded-lg px-2 py-2 text-xs font-semibold text-ink outline-none text-center cursor-pointer tabular-nums"
          @change="syncModelValue"
        >
          <option value="" class="bg-surface text-ink-muted">روز</option>
          <option
            v-for="d in days"
            :key="d"
            :value="String(d)"
            class="bg-surface text-ink"
          >
            {{ toPersianDigits(d) }}
          </option>
        </select>

        <select
          v-model="selectedMonth"
          aria-label="ماه تولد"
          :disabled="props.disabled"
          class="bg-surface border border-hairline focus:border-brass rounded-lg px-2 py-2 text-xs font-semibold text-ink outline-none text-center cursor-pointer"
          @change="syncModelValue"
        >
          <option value="" class="bg-surface text-ink-muted">ماه</option>
          <option
            v-for="(name, idx) in JALALI_MONTH_NAMES"
            :key="name"
            :value="String(idx + 1)"
            class="bg-surface text-ink"
          >
            {{ name }}
          </option>
        </select>

        <select
          v-model="selectedYear"
          aria-label="سال تولد"
          :disabled="props.disabled"
          class="bg-surface border border-hairline focus:border-brass rounded-lg px-2 py-2 text-xs font-semibold text-ink outline-none text-center cursor-pointer tabular-nums"
          @change="syncModelValue"
        >
          <option value="" class="bg-surface text-ink-muted">سال</option>
          <option
            v-for="y in years"
            :key="y"
            :value="String(y)"
            class="bg-surface text-ink"
          >
            {{ toPersianDigits(y) }}
          </option>
        </select>
      </div>

      <p
        v-if="formattedDisplay"
        class="text-[11px] text-brass font-semibold text-center pt-2 border-t border-hairline/70 mt-2 tabular-nums"
      >
        {{ formattedDisplay }}
      </p>
      <p
        v-else-if="isPartialSelection"
        class="text-[10px] text-amber-400 text-center pt-1.5"
      >
        برای ثبت تاریخ تولد، روز، ماه و سال را کامل انتخاب کنید.
      </p>
    </div>

    <p v-if="props.error" class="text-[11px] text-destructive font-medium">
      {{ props.error }}
    </p>
  </div>
</template>
