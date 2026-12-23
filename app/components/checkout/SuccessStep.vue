<script setup lang="ts">
import { ArrowLeft, Flame, CheckCircle2, Copy, Check } from 'lucide-vue-next';

interface Props {
  firstName: string;
  lastName: string;
  phone: string;
  items?: OrderItemDto[];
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
  <div class="text-center py-3 space-y-6">
    <div class="space-y-2">
      <CheckCircle2 class="w-9 h-9 text-emerald-400 mx-auto" :stroke-width="1.5" />
      <p class="text-xl font-black text-ink">
        {{ checkoutCopy.orderSuccessHeading }}
      </p>
      <p class="text-xs text-ink-muted inline-flex items-center justify-center gap-2">
        <span>{{ checkoutCopy.trackingCodePrefix }}</span>
        <span class="text-brass font-bold tracking-wider tabular-nums" dir="ltr">
          {{ trackingCode }}
        </span>
        <button
          type="button"
          aria-label="کپی کد پیگیری"
          class="p-1 text-ink-muted hover:text-ink transition-colors cursor-pointer"
          @click="copyTrackingCode"
        >
          <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-400" />
          <Copy v-else class="w-3.5 h-3.5" />
        </button>
      </p>
    </div>

    <div class="bg-paper text-paper-ink rounded-xl p-5 sm:p-6 max-w-md mx-auto space-y-4 text-right shadow-md">
      <div class="flex items-center justify-between border-b border-paper-ink/15 pb-3">
        <span class="text-xs font-black">{{ checkoutCopy.invoiceSummaryHeading }}</span>
        <span class="text-[11px] font-semibold text-paper-ink/65">کافه راز</span>
      </div>

      <dl class="space-y-2 text-xs">
        <div class="flex justify-between gap-3">
          <dt class="text-paper-ink/65">{{ checkoutCopy.receiverLabel }}</dt>
          <dd class="font-bold">{{ firstName }} {{ lastName }}</dd>
        </div>
        <div class="flex justify-between gap-3">
          <dt class="text-paper-ink/65">{{ checkoutCopy.contactPhoneLabel }}</dt>
          <dd class="font-bold tabular-nums">{{ toPersianDigits(phone) }}</dd>
        </div>
        <div v-if="totalWeightGrams > 0" class="flex justify-between gap-3">
          <dt class="text-paper-ink/65">{{ checkoutCopy.totalWeightLabel }}</dt>
          <dd class="font-bold tabular-nums">
            {{ formatPersianNumber(totalWeightGrams) }} {{ checkoutCopy.packageWeightUnit }}
          </dd>
        </div>
        <div class="flex justify-between gap-3">
          <dt class="text-paper-ink/65">{{ checkoutCopy.quantityLabel }}</dt>
          <dd class="font-bold tabular-nums">
            {{ toPersianDigits(totalPacks) }} {{ checkoutCopy.packageCountUnit }}
          </dd>
        </div>
      </dl>

      <ul
        v-if="items.length > 0"
        class="border-t border-dashed border-paper-ink/20 pt-3 space-y-2 text-[11px]"
      >
        <li
          v-for="(item, idx) in items"
          :key="`${item.itemTitle}-${idx}`"
          class="flex justify-between gap-3"
        >
          <span class="font-medium leading-snug">
            {{ item.itemType === 'standard_sku' ? item.itemTitle : `${item.blend} — ${item.grind}` }}
          </span>
          <span class="shrink-0 text-paper-ink/70 tabular-nums">
            {{ item.unitLabel || (item.weightGrams ? `${formatPersianNumber(item.weightGrams)}g` : '') }} × {{ toPersianDigits(item.quantity) }}
          </span>
        </li>
      </ul>

      <div
        v-if="roastInfo"
        class="border-t border-paper-ink/15 pt-2.5 flex items-center justify-between text-[11px] text-paper-ink/80"
      >
        <span>{{ checkoutCopy.roastFreshnessLabel }}</span>
        <span class="inline-flex items-center gap-1 font-semibold tabular-nums">
          <Flame class="w-3 h-3" />
          {{ roastInfo.freshnessLabel }} ({{ toPersianDigits(roastInfo.formattedDate) }})
        </span>
      </div>

      <div class="border-t border-paper-ink/15 pt-3 space-y-2 text-xs">
        <div class="flex justify-between gap-3 text-paper-ink/70">
          <span>{{ checkoutCopy.deliveryMethodLabel }}</span>
          <span class="tabular-nums">
            {{
              destination === 'other'
                ? `${checkoutCopy.destinationOtherSubPrefix} (${formatPersianNumber(shippingFee)} ت)`
                : `${checkoutCopy.destinationTehranSubPrefix} (${formatPersianNumber(shippingFee)} ت)`
            }}
          </span>
        </div>
        <div class="flex justify-between items-baseline pt-2 border-t border-paper-ink/20">
          <span class="font-bold">
            {{
              paymentStatus === 'paid'
                ? checkoutCopy.onlinePaidAmountLabel
                : paymentMethod === 'online'
                  ? `${checkoutCopy.invoiceAmountLabel} (در انتظار تسویه)`
                  : checkoutCopy.codAmountLabel
            }}
          </span>
          <span class="text-lg font-black tabular-nums">
            {{ formatPersianNumber(finalPrice) }}
            <span class="text-xs font-semibold">تومان</span>
          </span>
        </div>
      </div>
    </div>

    <p class="text-xs text-ink-muted leading-7 max-w-sm mx-auto">
      {{ checkoutCopy.successNoticeText }}
    </p>

    <div class="flex flex-col sm:flex-row justify-center gap-2.5 max-w-md mx-auto">
      <BaseButton
        size="default"
        class="flex-1 text-xs font-bold"
        @click="emit('viewProfile')"
      >
        <span>{{ checkoutCopy.profileRedirectButton }}</span>
        <ArrowLeft class="w-4 h-4 mr-1" />
      </BaseButton>
      <BaseButton
        variant="outline"
        size="default"
        class="text-xs"
        @click="emit('close')"
      >
        {{ checkoutCopy.closeModalButton }}
      </BaseButton>
    </div>
  </div>
</template>
