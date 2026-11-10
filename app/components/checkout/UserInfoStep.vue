<script setup lang="ts">
import { User, Phone, KeyRound } from 'lucide-vue-next';
import { formatPersianNumber, toEnglishDigits } from '~/core/normalizers';
import type { SiteCheckoutContent } from '~/domain/content.schema';
import type { RoastInfo } from '~/domain/shared.schema';

interface Props {
  firstName: string;
  lastName: string;
  phone: string;
  honeypot: string;
  finalPrice: number;
  isLoginMode: boolean;
  isCheckingPhone: boolean;
  fieldErrors: Record<string, string>;
  checkoutCopy: SiteCheckoutContent;
  summaryData: {
    blend: string;
    grind: string;
    weightGrams: number;
    quantity: number;
    roastInfo?: RoastInfo | null;
  };
}

defineProps<Props>();

const emit = defineEmits<{
  (e: 'update:firstName', val: string): void;
  (e: 'update:lastName', val: string): void;
  (e: 'update:phone', val: string): void;
  (e: 'update:honeypot', val: string): void;
  (e: 'toggleLoginMode'): void;
  (e: 'close'): void;
  (e: 'submit'): void;
}>();

function handlePhoneInput(event: Event) {
  const target = event.target as HTMLInputElement;
  emit('update:phone', toEnglishDigits(target.value));
}
</script>

<template>
  <form class="space-y-4" @submit.prevent="emit('submit')">
    <CheckoutOrderSummaryCard
      :blend="summaryData.blend"
      :grind="summaryData.grind"
      :weight-grams="summaryData.weightGrams"
      :quantity="summaryData.quantity"
      :roast-info="summaryData.roastInfo"
      :checkout-copy="checkoutCopy"
    />

    <!-- فیلد مخفی Honeypot ضدربات -->
    <div
      style="position: absolute; opacity: 0; top: 0; left: -9999px; height: 0; width: 0; overflow: hidden"
      aria-hidden="true"
    >
      <input
        type="text"
        name="company_website_url"
        tabindex="-1"
        autocomplete="off"
        :value="honeypot"
        @input="emit('update:honeypot', ($event.target as HTMLInputElement).value)"
      />
    </div>

    <div v-if="isLoginMode" class="space-y-4">
      <div
        class="text-center p-3 bg-stone-950/40 border border-stone-850 rounded-xl space-y-1"
      >
        <p class="text-xs text-stone-300 font-bold">
          {{ checkoutCopy.quickLoginBoxTitle }}
        </p>
        <p class="text-[10px] text-stone-400">
          {{ checkoutCopy.quickLoginBoxDesc }}
        </p>
      </div>

      <div class="space-y-1.5 text-right">
        <label class="text-xs font-bold text-stone-300 flex items-center gap-1">
          <Phone class="w-3.5 h-3.5 text-stone-500" />
          {{ checkoutCopy.phoneLabel }} <span class="text-red-500">*</span>
        </label>
        <input
          type="tel"
          dir="ltr"
          :value="phone"
          :placeholder="checkoutCopy.phonePlaceholder"
          :class="[
            'w-full bg-stone-950 border focus:ring-1 rounded-xl px-3 py-2.5 text-sm text-stone-100 outline-none transition-all text-left tracking-wider font-sans',
            fieldErrors.phone
              ? 'border-destructive/60 focus:border-destructive'
              : 'border-stone-800/80 focus:border-gold-500 focus:ring-gold-500',
          ]"
          @input="handlePhoneInput"
        />
        <p
          v-if="fieldErrors.phone"
          class="text-[10px] text-destructive font-bold mt-1"
        >
          {{ fieldErrors.phone }}
        </p>
      </div>
    </div>

    <template v-else>
      <div class="grid grid-cols-2 gap-3.5">
        <div class="space-y-1.5 text-right">
          <label
            class="text-xs font-bold text-stone-300 flex items-center gap-1"
          >
            <User class="w-3.5 h-3.5 text-stone-500" />
            {{ checkoutCopy.firstNameLabel }}
            <span class="text-red-500">*</span>
          </label>
          <input
            type="text"
            :value="firstName"
            :placeholder="checkoutCopy.firstNamePlaceholder"
            :class="[
              'w-full bg-stone-950 border focus:ring-1 rounded-xl px-3 py-2.5 text-sm text-stone-100 outline-none transition-all',
              fieldErrors.firstName
                ? 'border-destructive/60 focus:border-destructive'
                : 'border-stone-800/80 focus:border-gold-500 focus:ring-gold-500',
            ]"
            @input="
              emit('update:firstName', ($event.target as HTMLInputElement).value)
            "
          />
          <p
            v-if="fieldErrors.firstName"
            class="text-[10px] text-destructive font-bold mt-1"
          >
            {{ fieldErrors.firstName }}
          </p>
        </div>

        <div class="space-y-1.5 text-right">
          <label
            class="text-xs font-bold text-stone-300 flex items-center gap-1"
          >
            <User class="w-3.5 h-3.5 text-stone-500" />
            {{ checkoutCopy.lastNameLabel }} <span class="text-red-500">*</span>
          </label>
          <input
            type="text"
            :value="lastName"
            :placeholder="checkoutCopy.lastNamePlaceholder"
            :class="[
              'w-full bg-stone-950 border focus:ring-1 rounded-xl px-3 py-2.5 text-sm text-stone-100 outline-none transition-all',
              fieldErrors.lastName
                ? 'border-destructive/60 focus:border-destructive'
                : 'border-stone-800/80 focus:border-gold-500 focus:ring-gold-500',
            ]"
            @input="
              emit('update:lastName', ($event.target as HTMLInputElement).value)
            "
          />
          <p
            v-if="fieldErrors.lastName"
            class="text-[10px] text-destructive font-bold mt-1"
          >
            {{ fieldErrors.lastName }}
          </p>
        </div>
      </div>

      <div class="space-y-1.5 text-right">
        <label class="text-xs font-bold text-stone-300 flex items-center gap-1">
          <Phone class="w-3.5 h-3.5 text-stone-500" />
          {{ checkoutCopy.phoneLabel }} <span class="text-red-500">*</span>
        </label>
        <input
          type="tel"
          dir="ltr"
          :value="phone"
          :placeholder="checkoutCopy.phonePlaceholder"
          :class="[
            'w-full bg-stone-950 border focus:ring-1 rounded-xl px-3 py-2.5 text-sm text-stone-100 outline-none transition-all text-left tracking-wider font-sans',
            fieldErrors.phone
              ? 'border-destructive/60 focus:border-destructive'
              : 'border-stone-800/80 focus:border-gold-500 focus:ring-gold-500',
          ]"
          @input="handlePhoneInput"
        />
        <p
          v-if="fieldErrors.phone"
          class="text-[10px] text-destructive font-bold mt-1"
        >
          {{ fieldErrors.phone }}
        </p>
      </div>
    </template>

    <div class="text-center pt-1">
      <button
        type="button"
        class="text-xs text-gold-500 hover:text-gold-400 font-bold transition-all focus:outline-none cursor-pointer flex items-center justify-center gap-1 mx-auto"
        @click="emit('toggleLoginMode')"
      >
        <KeyRound class="w-3.5 h-3.5" />
        {{
          isLoginMode
            ? checkoutCopy.switchToRegisterText
            : checkoutCopy.switchToLoginText
        }}
      </button>
    </div>

    <div
      class="border-t border-stone-850 pt-4 mt-4 flex justify-between items-center"
    >
      <div class="text-right">
        <span class="text-[10px] text-stone-500 block font-bold">
          {{ checkoutCopy.totalInvoiceAmountLabel }}
        </span>
        <span class="text-sm font-black text-gold-500 font-sans">
          {{ formatPersianNumber(finalPrice) }} تومان
        </span>
      </div>
      <div class="flex gap-2">
        <UiBaseButton
          type="button"
          variant="ghost"
          class="text-stone-400 hover:text-stone-200 text-xs"
          @click="emit('close')"
        >
          {{ checkoutCopy.cancelButton }}
        </UiBaseButton>
        <UiBaseButton
          type="submit"
          :disabled="isCheckingPhone"
          class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-bold px-5 py-2.5 rounded-xl text-xs"
        >
          {{
            isCheckingPhone
              ? checkoutCopy.checkingButton
              : checkoutCopy.nextStepButton
          }}
        </UiBaseButton>
      </div>
    </div>
  </form>
</template>
