<script setup lang="ts">
import { Sparkles, ArrowRight, Flame, CheckCircle2, Copy, Check } from 'lucide-vue-next';

interface Props {
  firstName: string;
  lastName: string;
  phone: string;
  items?: OrderPackageItemInput[];
  selectedWeight: number;
  quantity: number;
  finalPrice: number;
  trackingCode: string;
  paymentMethod?: string;
  paymentStatus?: PaymentStatus;
  destination?: string;
  shippingFee?: number;
  checkoutCopy: SiteCheckoutContent;
  roastInfo?: RoastInfo | null;
}

const props = withDefaults(defineProps<Props>(), {
  items: () => [],
  paymentMethod: 'cod',
  paymentStatus: 'unpaid',
  destination: 'tehran',
  shippingFee: 0,
  roastInfo: null,
});

const emit = defineEmits<{
  close: [];
  viewProfile: [];
}>();

const copied = ref(false);
const totalWeightGrams = computed(() =>
  props.items.length > 0
    ? props.items.reduce((sum, it) => sum + it.weightGrams * it.quantity, 0)
    : props.selectedWeight,
);
const totalPacks = computed(() =>
  props.items.length > 0
    ? props.items.reduce((sum, it) => sum + it.quantity, 0)
    : props.quantity,
);

async function copyTrackingCode() {
  try {
    await navigator.clipboard.writeText(props.trackingCode);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    // ignore clipboard errors
  }
}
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
        class="text-xs text-stone-400 font-bold flex items-center justify-center gap-1.5"
      >
        {{ checkoutCopy.trackingCodePrefix }}
        <span class="text-gold-500 font-black tracking-wider font-sans" dir="ltr">
          {{ trackingCode }}
        </span>
        <button
          type="button"
          aria-label="کپی کد پیگیری"
          class="p-1 text-stone-400 hover:text-gold-400 rounded-md transition-colors cursor-pointer"
          @click="copyTrackingCode"
        >
          <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-400" />
          <Copy v-else class="w-3.5 h-3.5" />
        </button>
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
        <div>{{ checkoutCopy.totalWeightLabel }}</div>
        <div class="text-left text-stone-200 font-sans">
          {{ formatPersianNumber(totalWeightGrams) }}
          {{ checkoutCopy.packageWeightUnit }}
        </div>
        <div>{{ checkoutCopy.quantityLabel }}</div>
        <div class="text-left text-stone-200 font-sans">
          {{ toPersianDigits(totalPacks) }} {{ checkoutCopy.packageCountUnit }}
        </div>
        <div v-if="items.length > 1" class="col-span-2 space-y-1 pt-1 border-t border-stone-850/70">
          <div
            v-for="(item, idx) in items"
            :key="`${item.blend}-${item.grind}-${idx}`"
            class="flex justify-between gap-2 text-[10px] text-stone-400"
          >
            <span class="truncate">{{ item.blend }} • {{ item.grind }}</span>
            <span class="shrink-0 font-sans">
              {{ formatPersianNumber(item.weightGrams) }}g × {{ toPersianDigits(item.quantity) }}
            </span>
          </div>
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
            paymentStatus === 'paid'
              ? checkoutCopy.onlinePaidAmountLabel
              : paymentMethod === 'online'
                ? `${checkoutCopy.invoiceAmountLabel} (در انتظار تسویه آنلاین)`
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
