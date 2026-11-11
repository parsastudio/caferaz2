<script setup lang="ts">
import { Sparkles, ArrowRight, Flame, CheckCircle2 } from 'lucide-vue-next';

interface Props {
  firstName: string;
  lastName: string;
  phone: string;
  selectedWeight: number;
  quantity: number;
  finalPrice: number;
  trackingCode: string;
  paymentMethod?: string;
  destination?: string;
  shippingFee?: number;
  checkoutCopy: SiteCheckoutContent;
  roastInfo?: RoastInfo | null;
}

withDefaults(defineProps<Props>(), {
  paymentMethod: 'cod',
  destination: 'tehran',
  shippingFee: 0,
});

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'viewProfile'): void;
}>();
</script>

<template>
  <div class="text-center py-4 space-y-5">
    <div
      class="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto text-emerald-400"
    >
      <CheckCircle2 class="w-8 h-8" :stroke-width="1.5" />
    </div>

    <div class="space-y-1.5">
      <p class="text-lg font-black text-emerald-400">
        {{ checkoutCopy.orderSuccessHeading }}
      </p>
      <p
        class="text-xs text-stone-400 font-bold flex items-center justify-center gap-1"
      >
        {{ checkoutCopy.trackingCodePrefix }}
        <span class="text-gold-500 font-black tracking-wider font-sans">
          {{ trackingCode }}
        </span>
      </p>
    </div>

    <div
      class="bg-stone-950/50 p-4 border border-stone-850/80 rounded-2xl max-w-sm mx-auto space-y-3 text-right"
    >
      <span
        class="text-[10px] text-stone-500 font-black border-b border-stone-850/80 pb-2 flex items-center gap-1"
      >
        <Sparkles class="w-3.5 h-3.5 text-gold-500" />
        {{ checkoutCopy.invoiceSummaryHeading }}
      </span>
      <div class="grid grid-cols-2 gap-y-2 text-xs font-bold text-stone-300">
        <div>{{ checkoutCopy.receiverLabel }}</div>
        <div class="text-left text-stone-200 font-sans">
          {{ firstName }} {{ lastName }}
        </div>
        <div>{{ checkoutCopy.contactPhoneLabel }}</div>
        <div class="text-left text-stone-200 font-sans">
          {{ toPersianDigits(phone) }}
        </div>
        <div>{{ checkoutCopy.packWeightLabel }}</div>
        <div class="text-left text-stone-200 font-sans">
          {{ formatPersianNumber(selectedWeight) }}
          {{ checkoutCopy.packageWeightUnit }}
        </div>
        <div>{{ checkoutCopy.quantityLabel }}</div>
        <div class="text-left text-stone-200 font-sans">
          {{ toPersianDigits(quantity) }} {{ checkoutCopy.packageCountUnit }}
        </div>
        <template v-if="roastInfo">
          <div>{{ checkoutCopy.roastFreshnessLabel }}</div>
          <div
            class="text-left text-emerald-400 font-bold font-sans text-[11px] flex items-center justify-end gap-1"
          >
            <Flame class="w-3 h-3 text-emerald-400 shrink-0" />
            <span>
              {{ roastInfo.freshnessLabel }} ({{
                toPersianDigits(roastInfo.formattedDate)
              }})
            </span>
          </div>
        </template>
        <div>{{ checkoutCopy.deliveryMethodLabel }}</div>
        <div class="text-left text-stone-200 font-sans text-[11px]">
          {{
            destination === 'other'
              ? shippingFee === 0
                ? `${checkoutCopy.destinationOtherSubPrefix} (${checkoutCopy.freeShippingByWeightBadge})`
                : `${checkoutCopy.destinationOtherSubPrefix} (${formatPersianNumber(shippingFee)} تومان)`
              : shippingFee === 0
                ? `${checkoutCopy.destinationTehranSubPrefix} (${checkoutCopy.freeShippingByWeightBadge})`
                : `${checkoutCopy.destinationTehranSubPrefix} (${formatPersianNumber(shippingFee)} تومان)`
          }}
        </div>
        <div>
          {{
            paymentMethod === 'online'
              ? checkoutCopy.onlinePaidAmountLabel
              : destination === 'other'
                ? checkoutCopy.invoiceAmountLabel
                : checkoutCopy.codAmountLabel
          }}
        </div>
        <div class="text-left text-gold-400 font-black font-sans">
          {{ formatPersianNumber(finalPrice) }} تومان
        </div>
      </div>
    </div>

    <p class="text-[11px] text-stone-400 leading-relaxed max-w-xs mx-auto">
      {{ checkoutCopy.successNoticeText }}
    </p>

    <div class="flex flex-col gap-2 max-w-xs mx-auto pt-2">
      <BaseButton
        class="w-full bg-gold-500 hover:bg-gold-600 text-stone-950 font-black py-4 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-gold-500/5"
        @click="emit('viewProfile')"
      >
        {{ checkoutCopy.profileRedirectButton }}
        <ArrowRight class="w-4 h-4" />
      </BaseButton>
      <BaseButton
        variant="ghost"
        class="w-full text-stone-400 hover:text-stone-200 text-[11px] font-bold"
        @click="emit('close')"
      >
        {{ checkoutCopy.closeModalButton }}
      </BaseButton>
    </div>
  </div>
</template>
