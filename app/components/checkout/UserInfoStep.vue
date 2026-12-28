<script setup lang="ts">
import { User, Phone, KeyRound } from 'lucide-vue-next';
import type { DetailedCartLine } from '~/composables/useCart';

interface Props {
  finalPrice: number;
  isLoginMode: boolean;
  isCheckingPhone: boolean;
  fieldErrors: Record<string, string>;
  checkoutCopy: SiteCheckoutContent;
  summaryLines: DetailedCartLine[];
  roastInfo?: RoastInfo | null;
}

defineProps<Props>();

const firstName = defineModel<string>('firstName', { required: true });
const lastName = defineModel<string>('lastName', { required: true });
const phone = defineModel<string>('phone', { required: true });
const birthDate = defineModel<string>('birthDate', { default: '' });
const honeypot = defineModel<string>('honeypot', { required: true });

const emit = defineEmits<{
  toggleLoginMode: [];
  close: [];
  submit: [];
}>();

function handlePhoneInput(event: Event) {
  const target = event.target as HTMLInputElement;
  phone.value = toEnglishDigits(target.value);
}
</script>

<template>
  <form class="space-y-4" @submit.prevent="emit('submit')">
    <OrderSummaryCard
      :lines="summaryLines"
      :roast-info="roastInfo"
      :checkout-copy="checkoutCopy"
    />

    <!-- فیلد مخفی Honeypot ضدربات -->
    <div class="sr-only" aria-hidden="true">
      <input
        v-model="honeypot"
        type="text"
        name="company_website_url"
        tabindex="-1"
        autocomplete="off"
      />
    </div>

    <div v-if="isLoginMode" class="space-y-4">
      <div class="space-y-1 text-right">
        <p class="text-sm font-bold text-ink">
          {{ checkoutCopy.quickLoginBoxTitle }}
        </p>
        <p class="text-xs text-ink-muted">
          {{ checkoutCopy.quickLoginBoxDesc }}
        </p>
      </div>

      <div class="space-y-1.5 text-right">
        <label class="text-xs font-semibold text-ink-soft inline-flex items-center gap-1.5">
          <Phone class="w-3.5 h-3.5 text-ink-muted" />
          {{ checkoutCopy.phoneLabel }} <span class="text-destructive">*</span>
        </label>
        <input
          type="tel"
          dir="ltr"
          :value="phone"
          :placeholder="checkoutCopy.phonePlaceholder"
          :class="[
            'w-full bg-surface-sunken border focus:ring-1 rounded-lg px-3.5 py-2.5 text-sm text-ink outline-none transition-colors text-left tracking-wider tabular-nums',
            fieldErrors.phone
              ? 'border-destructive/70 focus:border-destructive focus:ring-destructive/30'
              : 'border-hairline-strong focus:border-brass focus:ring-brass/30',
          ]"
          @input="handlePhoneInput"
        />
        <p v-if="fieldErrors.phone" class="text-[11px] text-destructive font-medium">
          {{ fieldErrors.phone }}
        </p>
      </div>
    </div>

    <template v-else>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="space-y-1.5 text-right">
          <label class="text-xs font-semibold text-ink-soft inline-flex items-center gap-1.5">
            <User class="w-3.5 h-3.5 text-ink-muted" />
            {{ checkoutCopy.firstNameLabel }} <span class="text-destructive">*</span>
          </label>
          <input
            v-model="firstName"
            type="text"
            :placeholder="checkoutCopy.firstNamePlaceholder"
            :class="[
              'w-full bg-surface-sunken border focus:ring-1 rounded-lg px-3.5 py-2.5 text-sm text-ink outline-none transition-colors',
              fieldErrors.firstName
                ? 'border-destructive/70 focus:border-destructive focus:ring-destructive/30'
                : 'border-hairline-strong focus:border-brass focus:ring-brass/30',
            ]"
          />
          <p v-if="fieldErrors.firstName" class="text-[11px] text-destructive font-medium">
            {{ fieldErrors.firstName }}
          </p>
        </div>

        <div class="space-y-1.5 text-right">
          <label class="text-xs font-semibold text-ink-soft inline-flex items-center gap-1.5">
            <User class="w-3.5 h-3.5 text-ink-muted" />
            {{ checkoutCopy.lastNameLabel }} <span class="text-destructive">*</span>
          </label>
          <input
            v-model="lastName"
            type="text"
            :placeholder="checkoutCopy.lastNamePlaceholder"
            :class="[
              'w-full bg-surface-sunken border focus:ring-1 rounded-lg px-3.5 py-2.5 text-sm text-ink outline-none transition-colors',
              fieldErrors.lastName
                ? 'border-destructive/70 focus:border-destructive focus:ring-destructive/30'
                : 'border-hairline-strong focus:border-brass focus:ring-brass/30',
            ]"
          />
          <p v-if="fieldErrors.lastName" class="text-[11px] text-destructive font-medium">
            {{ fieldErrors.lastName }}
          </p>
        </div>
      </div>

      <div class="space-y-1.5 text-right">
        <label class="text-xs font-semibold text-ink-soft inline-flex items-center gap-1.5">
          <Phone class="w-3.5 h-3.5 text-ink-muted" />
          {{ checkoutCopy.phoneLabel }} <span class="text-destructive">*</span>
        </label>
        <input
          type="tel"
          dir="ltr"
          :value="phone"
          :placeholder="checkoutCopy.phonePlaceholder"
          :class="[
            'w-full bg-surface-sunken border focus:ring-1 rounded-lg px-3.5 py-2.5 text-sm text-ink outline-none transition-colors text-left tracking-wider tabular-nums',
            fieldErrors.phone
              ? 'border-destructive/70 focus:border-destructive focus:ring-destructive/30'
              : 'border-hairline-strong focus:border-brass focus:ring-brass/30',
          ]"
          @input="handlePhoneInput"
        />
        <p v-if="fieldErrors.phone" class="text-[11px] text-destructive font-medium">
          {{ fieldErrors.phone }}
        </p>
      </div>

      <JalaliBirthDatePicker
        v-model="birthDate"
        :disabled="isCheckingPhone"
        :error="fieldErrors.birthDate"
      />
    </template>

    <div class="pt-1">
      <button
        type="button"
        class="text-xs text-brass hover:text-brass-hover font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5"
        @click="emit('toggleLoginMode')"
      >
        <KeyRound class="w-3.5 h-3.5" />
        <span>
          {{
            isLoginMode
              ? checkoutCopy.switchToRegisterText
              : checkoutCopy.switchToLoginText
          }}
        </span>
      </button>
    </div>

    <div class="border-t border-hairline pt-4 mt-4 flex justify-between items-center gap-3">
      <div class="text-right">
        <span class="text-[11px] text-ink-muted block">
          {{ checkoutCopy.totalInvoiceAmountLabel }}
        </span>
        <span class="text-base font-black text-ink tabular-nums">
          {{ formatPersianNumber(finalPrice) }}
          <span class="text-[11px] font-normal text-ink-muted">تومان</span>
        </span>
      </div>
      <div class="flex gap-2">
        <BaseButton
          type="button"
          variant="ghost"
          size="sm"
          @click="emit('close')"
        >
          {{ checkoutCopy.cancelButton }}
        </BaseButton>
        <BaseButton
          type="submit"
          size="default"
          :disabled="isCheckingPhone"
          class="px-5 text-xs font-bold"
        >
          {{
            isCheckingPhone
              ? checkoutCopy.checkingButton
              : checkoutCopy.getOtpCodeButton
          }}
        </BaseButton>
      </div>
    </div>
  </form>
</template>
