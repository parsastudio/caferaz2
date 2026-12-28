<script setup lang="ts">
import {
  MapPin,
  Loader2,
  Ticket,
  Mail,
  Coffee,
} from 'lucide-vue-next';
import type { DetailedCartLine } from '~/composables/useCart';

interface Props {
  destination: DeliveryDestination;
  basePrice: number;
  directDiscountAmount: number;
  conditionalDiscountAmount: number;
  payableFinalPrice: number;
  shippingLabel: string;
  isFreeShipping: boolean;
  remainingForFreeShipping: number;
  freeShippingTarget: number | null;
  isLoggedIn: boolean;
  isSubmitting: boolean;
  appliedCoupon: { code: string; discountAmount: number } | null;
  couponError: string | null;
  isApplyingCoupon: boolean;
  fieldErrors: Record<string, string>;
  checkoutCopy: SiteCheckoutContent;
  summaryLines?: DetailedCartLine[];
  availableGrinds?: EspressoGrindOptionDto[];
  roastInfo?: RoastInfo | null;
}

const props = withDefaults(defineProps<Props>(), {
  summaryLines: () => [],
  availableGrinds: () => [],
  roastInfo: null,
});

const customBlendLines = computed(() =>
  props.summaryLines.filter((l) => l.itemType === 'custom_blend'),
);

const postalCode = defineModel<string>('postalCode', { required: true });
const paymentMethod = defineModel<PaymentMethod>('paymentMethod', { required: true });
const shippingAddress = defineModel<string>('shippingAddress', { required: true });
const couponCode = defineModel<string>('couponCode', { required: true });

const emit = defineEmits<{
  'update:destination': [val: DeliveryDestination];
  selectGrind: [lineKey: string, grind: EspressoGrindOptionDto];
  applyGrindAll: [grind: EspressoGrindOptionDto];
  applyCoupon: [];
  removeCoupon: [];
  back: [];
  submit: [];
}>();

function handlePostalCodeInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const clean = sanitizeNumericString(target.value).slice(0, 10);
  target.value = clean;
  postalCode.value = clean;
}
</script>

<template>
  <form
    class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start text-right"
    @submit.prevent="emit('submit')"
  >
    <div class="lg:col-span-7 space-y-6">
      <div
        v-if="customBlendLines.length > 0 && props.availableGrinds.length > 0"
        class="space-y-3 border-b border-hairline pb-5"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <label class="text-xs font-bold text-ink inline-flex items-center gap-1.5">
            <Coffee class="w-3.5 h-3.5 text-brass" />
            انتخاب نوع آسیاب دانه قهوه
            <span class="text-destructive">*</span>
          </label>
          <span
            v-if="customBlendLines.length > 1"
            class="text-[10px] text-ink-muted"
          >
            می‌توانید برای هر بسته جداگانه انتخاب کنید
          </span>
        </div>

        <div class="space-y-3">
          <div
            v-for="line in customBlendLines"
            :key="line.key"
            class="rounded-xl border border-hairline bg-surface-sunken/50 p-3.5 space-y-2.5"
          >
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="font-bold text-ink">
                {{ line.unitLabel }} — {{ line.blend }}
              </span>
              <span class="text-[11px] text-ink-muted tabular-nums">
                × {{ toPersianDigits(line.quantity) }}
              </span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                v-for="grind in props.availableGrinds"
                :key="grind.id"
                type="button"
                :aria-pressed="line.grind === grind.title"
                :class="[
                  'p-2.5 rounded-lg border text-right transition-colors cursor-pointer flex flex-col gap-0.5',
                  line.grind === grind.title
                    ? 'border-brass bg-brass/10 text-ink'
                    : 'border-hairline bg-surface hover:border-hairline-strong text-ink-soft',
                ]"
                @click="emit('selectGrind', line.key, grind)"
              >
                <span class="text-[11px] font-bold leading-snug">
                  {{ grind.title }}
                </span>
                <span class="text-[10px] text-ink-muted leading-normal">
                  {{ grind.description }}
                </span>
              </button>
            </div>

            <button
              v-if="
                customBlendLines.length > 1 &&
                line.grind &&
                props.availableGrinds.some((g) => g.title === line.grind)
              "
              type="button"
              class="text-[10px] text-brass hover:underline font-semibold cursor-pointer"
              @click="
                emit(
                  'applyGrindAll',
                  props.availableGrinds.find((g) => g.title === line.grind)!,
                )
              "
            >
              اعمال همین نوع آسیاب برای همه بسته‌های اسپرسو
            </button>
          </div>
        </div>

        <p v-if="fieldErrors.grind" class="text-[11px] text-destructive font-medium">
          {{ fieldErrors.grind }}
        </p>
      </div>

      <div class="space-y-2">
        <label class="text-xs font-bold text-ink block">
          {{ checkoutCopy.deliveryAreaLabel }}
          <span class="text-destructive">*</span>
        </label>
        <div class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            :aria-pressed="destination === 'tehran'"
            :class="[
              'p-3.5 rounded-lg border text-right transition-colors cursor-pointer flex items-start justify-between gap-2 select-none',
              destination === 'tehran'
                ? 'border-brass bg-brass/10'
                : 'border-hairline bg-surface-sunken/60 hover:border-hairline-strong',
            ]"
            @click="emit('update:destination', 'tehran')"
          >
            <div class="space-y-0.5">
              <span class="text-xs font-bold text-ink block">
                {{ checkoutCopy.destinationTehranTitle }}
              </span>
              <span
                :class="[
                  'text-[11px] block',
                  isFreeShipping ? 'text-emerald-400 font-medium' : 'text-ink-muted',
                ]"
              >
                {{ shippingLabel }}
              </span>
            </div>
            <span
              :class="[
                'mt-0.5 size-2.5 rounded-full shrink-0 border',
                destination === 'tehran'
                  ? 'border-brass bg-brass'
                  : 'border-hairline-strong',
              ]"
            />
          </button>

          <button
            type="button"
            :aria-pressed="destination === 'other'"
            :class="[
              'p-3.5 rounded-lg border text-right transition-colors cursor-pointer flex items-start justify-between gap-2 select-none',
              destination === 'other'
                ? 'border-brass bg-brass/10'
                : 'border-hairline bg-surface-sunken/60 hover:border-hairline-strong',
            ]"
            @click="emit('update:destination', 'other')"
          >
            <div class="space-y-0.5">
              <span class="text-xs font-bold text-ink block">
                {{ checkoutCopy.destinationOtherTitle }}
              </span>
              <span
                :class="[
                  'text-[11px] block',
                  isFreeShipping ? 'text-emerald-400 font-medium' : 'text-ink-muted',
                ]"
              >
                {{ shippingLabel }}
              </span>
            </div>
            <span
              :class="[
                'mt-0.5 size-2.5 rounded-full shrink-0 border',
                destination === 'other'
                  ? 'border-brass bg-brass'
                  : 'border-hairline-strong',
              ]"
            />
          </button>
        </div>
      </div>

      <div class="space-y-1.5">
        <label class="text-xs font-bold text-ink inline-flex items-center gap-1.5">
          <MapPin class="w-3.5 h-3.5 text-ink-muted" />
          {{ checkoutCopy.shippingAddressLabel }}
          <span class="text-destructive">*</span>
        </label>
        <textarea
          v-model="shippingAddress"
          rows="2"
          :placeholder="
            destination === 'tehran'
              ? checkoutCopy.tehranAddressPlaceholder
              : checkoutCopy.shippingAddressPlaceholder
          "
          :class="[
            'w-full bg-surface-sunken border focus:ring-1 rounded-lg px-3.5 py-2.5 text-xs sm:text-sm text-ink outline-none transition-colors resize-none leading-relaxed text-right',
            fieldErrors.shippingAddress
              ? 'border-destructive/70 focus:border-destructive focus:ring-destructive/30'
              : 'border-hairline-strong focus:border-brass focus:ring-brass/30',
          ]"
        />
        <p v-if="fieldErrors.shippingAddress" class="text-[11px] text-destructive font-medium">
          {{ fieldErrors.shippingAddress }}
        </p>
      </div>

      <div
        :class="[
          'grid transition-all duration-200 ease-in-out',
          destination === 'other'
            ? 'grid-rows-[1fr] opacity-100'
            : 'grid-rows-[0fr] opacity-0 pointer-events-none',
        ]"
      >
        <div class="overflow-hidden">
          <div class="space-y-1.5 pt-0.5">
            <label class="text-xs font-bold text-ink inline-flex items-center gap-1.5">
              <Mail class="w-3.5 h-3.5 text-brass" />
              {{ checkoutCopy.postalCodeLabel }}
              <span class="text-destructive">*</span>
            </label>
            <input
              type="text"
              inputmode="numeric"
              maxlength="10"
              dir="ltr"
              :disabled="destination !== 'other'"
              :tabindex="destination === 'other' ? 0 : -1"
              :value="postalCode"
              :placeholder="checkoutCopy.postalCodePlaceholder"
              :class="[
                'w-full bg-surface-sunken border focus:ring-1 rounded-lg px-3.5 py-2.5 text-sm text-ink outline-none text-left tracking-widest tabular-nums',
                fieldErrors.postalCode
                  ? 'border-destructive/70 focus:border-destructive focus:ring-destructive/30'
                  : 'border-hairline-strong focus:border-brass focus:ring-brass/30',
              ]"
              @input="handlePostalCodeInput"
            />
            <p v-if="fieldErrors.postalCode" class="text-[11px] text-destructive font-medium">
              {{ fieldErrors.postalCode }}
            </p>
          </div>
        </div>
      </div>

      <div class="space-y-2">
        <label class="text-xs font-bold text-ink block">
          {{ checkoutCopy.paymentMethodLabel }}
        </label>

        <div
          v-if="destination === 'other'"
          class="w-full border border-brass/40 bg-brass/5 rounded-lg p-3.5 flex items-start justify-between gap-2"
        >
          <div class="space-y-0.5">
            <span class="text-xs font-bold text-ink block">
              {{ checkoutCopy.onlineOnlyOtherCitiesTitle }}
            </span>
            <span class="text-[11px] text-ink-muted block">
              {{ checkoutCopy.onlineOnlyOtherCitiesSub }}
            </span>
          </div>
          <span class="mt-1 size-2.5 rounded-full bg-brass shrink-0" />
        </div>

        <div v-else class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            :aria-pressed="paymentMethod === 'cod'"
            :class="[
              'p-3 rounded-lg border text-right transition-colors cursor-pointer flex items-start justify-between gap-2 select-none',
              paymentMethod === 'cod'
                ? 'border-brass bg-brass/10'
                : 'border-hairline bg-surface-sunken/60 hover:border-hairline-strong',
            ]"
            @click="paymentMethod = 'cod'"
          >
            <div class="space-y-0.5">
              <span class="text-xs font-bold text-ink block">
                {{ checkoutCopy.codPaymentTitle }}
              </span>
              <span class="text-[11px] text-ink-muted block">
                {{ checkoutCopy.codPaymentSub }}
              </span>
            </div>
            <span
              :class="[
                'mt-0.5 size-2.5 rounded-full shrink-0 border',
                paymentMethod === 'cod'
                  ? 'border-brass bg-brass'
                  : 'border-hairline-strong',
              ]"
            />
          </button>

          <button
            type="button"
            :aria-pressed="paymentMethod === 'online'"
            :class="[
              'p-3 rounded-lg border text-right transition-colors cursor-pointer flex items-start justify-between gap-2 select-none',
              paymentMethod === 'online'
                ? 'border-brass bg-brass/10'
                : 'border-hairline bg-surface-sunken/60 hover:border-hairline-strong',
            ]"
            @click="paymentMethod = 'online'"
          >
            <div class="space-y-0.5">
              <span class="text-xs font-bold text-ink block">
                {{ checkoutCopy.onlinePaymentTitle }}
              </span>
              <span class="text-[11px] text-ink-muted block">
                {{ checkoutCopy.onlinePaymentSub }}
              </span>
            </div>
            <span
              :class="[
                'mt-0.5 size-2.5 rounded-full shrink-0 border',
                paymentMethod === 'online'
                  ? 'border-brass bg-brass'
                  : 'border-hairline-strong',
              ]"
            />
          </button>
        </div>
      </div>

      <div class="space-y-2 border-t border-hairline pt-5">
        <label class="text-xs font-semibold text-ink-soft inline-flex items-center gap-1.5">
          <Ticket class="w-3.5 h-3.5 text-brass" />
          {{ checkoutCopy.couponPromptLabel }}
        </label>
        <div class="flex gap-2">
          <input
            v-model="couponCode"
            type="text"
            dir="ltr"
            :placeholder="checkoutCopy.couponPlaceholder"
            :disabled="Boolean(appliedCoupon) || isApplyingCoupon"
            class="flex-1 bg-surface-sunken border border-hairline-strong focus:border-brass rounded-lg px-3.5 py-2 text-xs sm:text-sm text-ink outline-none text-left font-bold tracking-wider uppercase"
            @keydown.enter.prevent="emit('applyCoupon')"
          />
          <BaseButton
            v-if="appliedCoupon"
            type="button"
            variant="destructive"
            size="sm"
            class="h-10 px-3.5"
            @click="emit('removeCoupon')"
          >
            {{ checkoutCopy.removeCouponButton }}
          </BaseButton>
          <BaseButton
            v-else
            type="button"
            variant="outline"
            size="sm"
            :disabled="isApplyingCoupon || !couponCode.trim()"
            class="h-10 px-4"
            @click="emit('applyCoupon')"
          >
            {{
              isApplyingCoupon
                ? checkoutCopy.applyingCouponButton
                : checkoutCopy.applyCouponButton
            }}
          </BaseButton>
        </div>
        <p v-if="couponError" class="text-[11px] text-destructive font-medium">
          {{ couponError }}
        </p>
        <p v-if="appliedCoupon" class="text-[11px] text-emerald-400 font-medium tabular-nums">
          {{ checkoutCopy.couponSuccessPrefix }}
          {{ formatPersianNumber(appliedCoupon.discountAmount) }} تومان.
        </p>
      </div>
    </div>

    <aside class="lg:col-span-5 lg:sticky lg:top-0 space-y-5 lg:pr-6 lg:border-r lg:border-hairline">
      <OrderSummaryCard
        v-if="summaryLines.length > 0"
        :lines="summaryLines"
        :roast-info="roastInfo"
        :checkout-copy="checkoutCopy"
      />

      <div class="space-y-2.5 text-xs">
        <span class="text-[11px] text-ink-muted font-semibold block">
          {{ checkoutCopy.breakdownTitle }}
        </span>
        <div class="flex justify-between items-center text-ink-muted">
          <span>{{ checkoutCopy.basePriceLabel }}</span>
          <span class="tabular-nums text-ink-soft font-medium">
            {{ formatPersianNumber(basePrice) }} تومان
          </span>
        </div>
        <div
          v-if="directDiscountAmount > 0"
          class="flex justify-between items-center text-emerald-400"
        >
          <span>{{ checkoutCopy.directDiscountLabel }}</span>
          <span class="tabular-nums font-medium">
            −{{ formatPersianNumber(directDiscountAmount) }} تومان
          </span>
        </div>
        <div
          v-if="conditionalDiscountAmount > 0"
          class="flex justify-between items-center text-emerald-400"
        >
          <span>{{ checkoutCopy.conditionalDiscountLabel }}</span>
          <span class="tabular-nums font-medium">
            −{{ formatPersianNumber(conditionalDiscountAmount) }} تومان
          </span>
        </div>
        <div
          v-if="appliedCoupon"
          class="flex justify-between items-center text-emerald-400"
        >
          <span>
            {{ checkoutCopy.userCouponDiscountPrefix }} ({{ appliedCoupon.code }})
          </span>
          <span class="tabular-nums font-medium">
            −{{ formatPersianNumber(appliedCoupon.discountAmount) }} تومان
          </span>
        </div>
        <div class="flex justify-between items-center gap-3 text-ink-muted">
          <span>{{ checkoutCopy.shippingCostLabel }}</span>
          <span
            :class="[
              'font-medium',
              isFreeShipping ? 'text-emerald-400' : 'text-ink-soft',
            ]"
          >
            {{ shippingLabel }}
          </span>
        </div>
        <p
          v-if="freeShippingTarget && !isFreeShipping"
          class="text-[11px] text-ink-muted tabular-nums"
        >
          {{ formatPersianNumber(remainingForFreeShipping) }} تومان مانده تا ارسال رایگان.
        </p>
        <div class="border-t-2 border-brass/70 pt-3 flex justify-between items-baseline">
          <span class="text-xs font-bold text-ink">
            {{ checkoutCopy.finalPayableLabel }}
          </span>
          <span class="text-lg font-black text-ink tabular-nums">
            {{ formatPersianNumber(payableFinalPrice) }}
            <span class="text-[11px] font-normal text-ink-muted">تومان</span>
          </span>
        </div>
      </div>

      <div class="flex flex-col gap-2 pt-2">
        <BaseButton
          type="submit"
          size="lg"
          :disabled="isSubmitting"
          class="w-full h-11 text-xs sm:text-sm font-bold"
        >
          <span v-if="isSubmitting" class="inline-flex items-center gap-1.5">
            <Loader2 class="w-4 h-4 animate-spin" />
            {{ checkoutCopy.submittingButton }}
          </span>
          <span v-else>
            {{ checkoutCopy.completeOrderButton }}
          </span>
        </BaseButton>
        <BaseButton
          v-if="!isLoggedIn"
          type="button"
          variant="ghost"
          size="sm"
          class="w-full"
          @click="emit('back')"
        >
          {{ checkoutCopy.backButton }}
        </BaseButton>
      </div>
    </aside>
  </form>
</template>
