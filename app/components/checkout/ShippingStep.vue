<script setup lang="ts">
import {
  MapPin,
  Check,
  Loader2,
  Ticket,
  Bike,
  Mail,
  CreditCard,
  Banknote,
  Building2,
} from 'lucide-vue-next';
import { formatPersianNumber, toEnglishDigits } from '~/core/normalizers';
import type { SiteCheckoutContent } from '~/domain/content.schema';
import type {
  DeliveryDestination,
  PaymentMethod,
  TehranZone,
} from '~/domain/order.schema';

interface Props {
  destination: DeliveryDestination;
  tehranZone: TehranZone;
  postalCode: string;
  paymentMethod: PaymentMethod;
  shippingAddress: string;
  basePrice: number;
  directDiscountAmount: number;
  conditionalDiscountAmount: number;
  payableFinalPrice: number;
  tehranDeliveryFee: number;
  isLoggedIn: boolean;
  isSubmitting: boolean;
  couponCode: string;
  appliedCoupon: { code: string; discountAmount: number } | null;
  couponError: string | null;
  isApplyingCoupon: boolean;
  fieldErrors: Record<string, string>;
  checkoutCopy: SiteCheckoutContent;
}

defineProps<Props>();

const emit = defineEmits<{
  (e: 'update:destination', val: DeliveryDestination): void;
  (e: 'update:tehranZone', val: TehranZone): void;
  (e: 'update:postalCode', val: string): void;
  (e: 'update:paymentMethod', val: PaymentMethod): void;
  (e: 'update:shippingAddress', val: string): void;
  (e: 'update:couponCode', val: string): void;
  (e: 'applyCoupon'): void;
  (e: 'removeCoupon'): void;
  (e: 'back'): void;
  (e: 'submit'): void;
}>();

function handlePostalCodeInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const cleaned = toEnglishDigits(target.value).replace(/[^0-9]/g, '');
  emit('update:postalCode', cleaned);
}
</script>

<template>
  <form class="space-y-3.5 text-right" @submit.prevent="emit('submit')">
    <!-- ۱. انتخاب محدوده تحویل -->
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-stone-300 flex items-center gap-1.5">
        <Building2 class="w-3.5 h-3.5 text-gold-500" />
        محدوده تحویل سفارش: <span class="text-red-500">*</span>
      </label>
      <div class="grid grid-cols-2 gap-2">
        <button
          type="button"
          :class="[
            'p-2.5 sm:p-3 rounded-2xl border text-right transition-all cursor-pointer flex items-center justify-between gap-1.5 select-none',
            destination === 'tehran'
              ? 'border-gold-500 bg-gold-500/10 text-gold-400 shadow-md ring-1 ring-gold-500/30'
              : 'border-stone-800 bg-stone-950/60 hover:border-stone-700 text-stone-400 hover:text-stone-200',
          ]"
          @click="emit('update:destination', 'tehran')"
        >
          <div class="flex items-center gap-2 sm:gap-2.5">
            <div
              :class="[
                'w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                destination === 'tehran'
                  ? 'bg-gold-500 text-stone-950'
                  : 'bg-stone-900 text-stone-400',
              ]"
            >
              <Bike class="w-4 h-4" />
            </div>
            <div>
              <span class="text-xs font-black text-stone-100 block">
                داخل تهران
              </span>
              <span class="text-[10px] text-stone-400 block mt-0.5">
                تحویل سریع پیک
              </span>
            </div>
          </div>
          <div
            :class="[
              'w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0',
              destination === 'tehran'
                ? 'border-gold-500 bg-gold-500'
                : 'border-stone-700',
            ]"
          >
            <div
              v-if="destination === 'tehran'"
              class="w-1.5 h-1.5 rounded-full bg-stone-950"
            />
          </div>
        </button>

        <button
          type="button"
          :class="[
            'p-2.5 sm:p-3 rounded-2xl border text-right transition-all cursor-pointer flex items-center justify-between gap-1.5 select-none',
            destination === 'other'
              ? 'border-gold-500 bg-gold-500/10 text-gold-400 shadow-md ring-1 ring-gold-500/30'
              : 'border-stone-800 bg-stone-950/60 hover:border-stone-700 text-stone-400 hover:text-stone-200',
          ]"
          @click="emit('update:destination', 'other')"
        >
          <div class="flex items-center gap-2 sm:gap-2.5">
            <div
              :class="[
                'w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                destination === 'other'
                  ? 'bg-gold-500 text-stone-950'
                  : 'bg-stone-900 text-stone-400',
              ]"
            >
              <Mail class="w-4 h-4" />
            </div>
            <div>
              <span class="text-xs font-black text-stone-100 block">
                سایر شهرها
              </span>
              <span class="text-[10px] text-stone-400 block mt-0.5">
                ارسال اداره پست
              </span>
            </div>
          </div>
          <div
            :class="[
              'w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0',
              destination === 'other'
                ? 'border-gold-500 bg-gold-500'
                : 'border-stone-700',
            ]"
          >
            <div
              v-if="destination === 'other'"
              class="w-1.5 h-1.5 rounded-full bg-stone-950"
            />
          </div>
        </button>
      </div>
    </div>

    <!-- ۲. انتخاب منطقه در تهران -->
    <div v-if="destination === 'tehran'" class="space-y-1.5">
      <label class="text-xs font-bold text-stone-300 flex items-center gap-1.5">
        <MapPin class="w-3.5 h-3.5 text-gold-500" />
        منطقه تحویل در تهران: <span class="text-red-500">*</span>
      </label>
      <div class="grid grid-cols-3 gap-2">
        <button
          type="button"
          :class="[
            'p-2 sm:p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 select-none',
            tehranZone === 'piroozi'
              ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400 shadow-md ring-1 ring-emerald-500/30'
              : 'border-stone-800 bg-stone-950/60 hover:border-stone-700 text-stone-400 hover:text-stone-200',
          ]"
          @click="emit('update:tehranZone', 'piroozi')"
        >
          <span class="text-xs font-black text-stone-100 block">پیروزی</span>
          <span class="text-[10px] text-emerald-400 font-bold block">
            ارسال رایگان 🎉
          </span>
        </button>

        <button
          type="button"
          :class="[
            'p-2 sm:p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 select-none',
            tehranZone === 'hakimieh'
              ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400 shadow-md ring-1 ring-emerald-500/30'
              : 'border-stone-800 bg-stone-950/60 hover:border-stone-700 text-stone-400 hover:text-stone-200',
          ]"
          @click="emit('update:tehranZone', 'hakimieh')"
        >
          <span class="text-xs font-black text-stone-100 block">حکیمیه</span>
          <span class="text-[10px] text-emerald-400 font-bold block">
            ارسال رایگان 🎉
          </span>
        </button>

        <button
          type="button"
          :class="[
            'p-2 sm:p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 select-none',
            tehranZone === 'other_tehran'
              ? 'border-gold-500 bg-gold-500/10 text-gold-400 shadow-md ring-1 ring-gold-500/30'
              : 'border-stone-800 bg-stone-950/60 hover:border-stone-700 text-stone-400 hover:text-stone-200',
          ]"
          @click="emit('update:tehranZone', 'other_tehran')"
        >
          <span class="text-xs font-black text-stone-100 block">
            سایر مناطق
          </span>
          <span class="text-[10px] text-stone-300 font-sans block font-bold">
            {{ formatPersianNumber(tehranDeliveryFee) }} ت
          </span>
        </button>
      </div>
    </div>

    <!-- ۳. آدرس محل تحویل -->
    <div class="space-y-1">
      <label class="text-xs font-bold text-stone-300 flex items-center gap-1">
        <MapPin class="w-3.5 h-3.5 text-stone-500" />
        {{ checkoutCopy.shippingAddressLabel }}
        <span class="text-red-500">*</span>
      </label>
      <textarea
        rows="2"
        :value="shippingAddress"
        :placeholder="
          destination === 'tehran'
            ? 'تهران، منطقه/محله، خیابان، کوچه، پلاک، واحد...'
            : 'استان، شهر، خیابان، کوچه، پلاک، واحد...'
        "
        :class="[
          'w-full bg-stone-950 border focus:ring-1 rounded-xl px-3 py-2 text-xs sm:text-sm text-stone-100 outline-none transition-all resize-none leading-relaxed text-right',
          fieldErrors.shippingAddress
            ? 'border-destructive/60 focus:border-destructive'
            : 'border-stone-800/80 focus:border-gold-500 focus:ring-gold-500',
        ]"
        @input="
          emit(
            'update:shippingAddress',
            ($event.target as HTMLTextAreaElement).value,
          )
        "
      />
      <p
        v-if="fieldErrors.shippingAddress"
        class="text-[10px] text-destructive font-bold"
      >
        {{ fieldErrors.shippingAddress }}
      </p>
    </div>

    <!-- ۴. کد پستی برای شهرستان با انیمیشن ارتفاع بدون پرش -->
    <div
      :class="[
        'grid transition-all duration-200 ease-in-out',
        destination === 'other'
          ? 'grid-rows-[1fr] opacity-100'
          : 'grid-rows-[0fr] opacity-0 pointer-events-none',
      ]"
    >
      <div class="overflow-hidden">
        <div class="space-y-1 pt-0.5">
          <label
            class="text-xs font-bold text-stone-300 flex items-center gap-1"
          >
            <Mail class="w-3.5 h-3.5 text-gold-500" />
            کد پستی ۱۰ رقمی:
          </label>
          <input
            type="text"
            inputmode="numeric"
            maxlength="10"
            dir="ltr"
            :value="postalCode"
            placeholder="مثال: ۱۲۳۴۵۶۷۸۹۰"
            class="w-full bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 focus:ring-gold-500 rounded-xl px-3.5 py-2 text-xs text-stone-100 outline-none text-left font-sans tracking-widest"
            @input="handlePostalCodeInput"
          />
        </div>
      </div>
    </div>

    <!-- ۵. شیوه پرداخت -->
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-stone-300 block">
        {{ checkoutCopy.paymentMethodLabel }}:
      </label>

      <div
        v-if="destination === 'other'"
        class="w-full bg-stone-950 border border-gold-500/30 bg-gold-500/5 rounded-2xl p-2.5 sm:p-3 flex items-center justify-between min-h-[50px]"
      >
        <div class="flex items-center gap-2.5">
          <div
            class="w-8 h-8 rounded-xl bg-gold-500/10 text-gold-500 flex items-center justify-center shrink-0"
          >
            <CreditCard class="w-4 h-4" />
          </div>
          <div class="text-right">
            <span class="text-xs font-bold text-gold-400 block">
              پرداخت آنلاین اینترنتی
            </span>
            <span class="text-[10px] text-stone-400 block mt-0.5">
              ارسال با پست پیشتاز اداره پست با تسویه فوری شتاب
            </span>
          </div>
        </div>
        <div
          class="w-4 h-4 rounded-full bg-gold-500 flex items-center justify-center shrink-0"
        >
          <Check class="w-2.5 h-2.5 text-stone-950" :stroke-width="3" />
        </div>
      </div>

      <div v-else class="grid grid-cols-2 gap-2 min-h-[50px]">
        <button
          type="button"
          :class="[
            'p-2.5 rounded-2xl border text-right transition-all cursor-pointer flex items-center justify-between select-none',
            paymentMethod === 'cod'
              ? 'border-gold-500 bg-gold-500/10 text-gold-400 shadow-md ring-1 ring-gold-500/30'
              : 'border-stone-800 bg-stone-950/60 hover:border-stone-700 text-stone-400 hover:text-stone-200',
          ]"
          @click="emit('update:paymentMethod', 'cod')"
        >
          <div class="flex items-center gap-2">
            <Banknote class="w-4 h-4 text-gold-500 shrink-0" />
            <div>
              <span class="text-xs font-bold text-stone-200 block truncate">
                {{ checkoutCopy.codPaymentTitle }}
              </span>
              <span
                class="text-[10px] text-stone-400 block mt-0.5 truncate"
              >
                هنگام تحویل پیک
              </span>
            </div>
          </div>
          <div
            :class="[
              'w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0',
              paymentMethod === 'cod'
                ? 'border-gold-500 bg-gold-500'
                : 'border-stone-700',
            ]"
          >
            <div
              v-if="paymentMethod === 'cod'"
              class="w-1.5 h-1.5 rounded-full bg-stone-950"
            />
          </div>
        </button>

        <button
          type="button"
          :class="[
            'p-2.5 rounded-2xl border text-right transition-all cursor-pointer flex items-center justify-between select-none',
            paymentMethod === 'online'
              ? 'border-gold-500 bg-gold-500/10 text-gold-400 shadow-md ring-1 ring-gold-500/30'
              : 'border-stone-800 bg-stone-950/60 hover:border-stone-700 text-stone-400 hover:text-stone-200',
          ]"
          @click="emit('update:paymentMethod', 'online')"
        >
          <div class="flex items-center gap-2">
            <CreditCard class="w-4 h-4 text-gold-500 shrink-0" />
            <div>
              <span class="text-xs font-bold text-stone-200 block truncate">
                پرداخت آنلاین
              </span>
              <span
                class="text-[10px] text-stone-400 block mt-0.5 truncate"
              >
                کارت‌های شتاب
              </span>
            </div>
          </div>
          <div
            :class="[
              'w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0',
              paymentMethod === 'online'
                ? 'border-gold-500 bg-gold-500'
                : 'border-stone-700',
            ]"
          >
            <div
              v-if="paymentMethod === 'online'"
              class="w-1.5 h-1.5 rounded-full bg-stone-950"
            />
          </div>
        </button>
      </div>
    </div>

    <!-- ۶. کوپن تخفیف -->
    <div class="space-y-1.5 border-t border-stone-800/60 pt-3">
      <label class="text-xs font-bold text-stone-300 flex items-center gap-1.5">
        <Ticket class="w-3.5 h-3.5 text-gold-500" />
        {{ checkoutCopy.couponPromptLabel }}
      </label>
      <div class="flex gap-2">
        <input
          type="text"
          dir="ltr"
          :value="couponCode"
          :placeholder="checkoutCopy.couponPlaceholder"
          :disabled="Boolean(appliedCoupon) || isApplyingCoupon"
          class="flex-1 bg-stone-950 border border-stone-800 focus:border-gold-500 focus:ring-1 rounded-xl px-3 py-2 text-xs sm:text-sm text-stone-100 outline-none text-left font-sans font-bold tracking-wider"
          @input="
            emit(
              'update:couponCode',
              ($event.target as HTMLInputElement).value.toUpperCase(),
            )
          "
        />
        <BaseButton
          v-if="appliedCoupon"
          type="button"
          variant="destructive"
          class="rounded-xl px-3.5 text-xs font-bold shrink-0 h-9"
          @click="emit('removeCoupon')"
        >
          {{ checkoutCopy.removeCouponButton }}
        </BaseButton>
        <BaseButton
          v-else
          type="button"
          :disabled="isApplyingCoupon || !couponCode.trim()"
          class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-bold rounded-xl px-4 text-xs shrink-0 h-9"
          @click="emit('applyCoupon')"
        >
          {{
            isApplyingCoupon
              ? checkoutCopy.applyingCouponButton
              : checkoutCopy.applyCouponButton
          }}
        </BaseButton>
      </div>
      <p v-if="couponError" class="text-[10px] text-destructive font-bold">
        {{ couponError }}
      </p>
      <p
        v-if="appliedCoupon"
        class="text-[10px] text-emerald-400 font-bold flex items-center gap-1"
      >
        ✓ {{ checkoutCopy.couponSuccessPrefix }}
        {{ formatPersianNumber(appliedCoupon.discountAmount) }} تومان.
      </p>
    </div>

    <!-- ۷. ریز محاسبات فاکتور -->
    <div
      class="bg-stone-950/40 border border-stone-850 p-3 sm:p-3.5 rounded-2xl space-y-2 text-right"
    >
      <span class="text-[10px] text-stone-500 font-bold block">
        {{ checkoutCopy.breakdownTitle }}
      </span>
      <div class="space-y-1.5 text-xs">
        <div class="flex justify-between items-center text-stone-400">
          <span>{{ checkoutCopy.basePriceLabel }}</span>
          <span class="font-sans font-bold">
            {{ formatPersianNumber(basePrice) }} تومان
          </span>
        </div>
        <div
          v-if="directDiscountAmount > 0"
          class="flex justify-between items-center text-red-400"
        >
          <span>{{ checkoutCopy.directDiscountLabel }}</span>
          <span class="font-sans font-bold">
            -{{ formatPersianNumber(directDiscountAmount) }} تومان
          </span>
        </div>
        <div
          v-if="conditionalDiscountAmount > 0"
          class="flex justify-between items-center text-red-400"
        >
          <span>{{ checkoutCopy.conditionalDiscountLabel }}</span>
          <span class="font-sans font-bold">
            -{{ formatPersianNumber(conditionalDiscountAmount) }} تومان
          </span>
        </div>
        <div
          v-if="appliedCoupon"
          class="flex justify-between items-center text-red-400"
        >
          <span>
            {{ checkoutCopy.userCouponDiscountPrefix }} ({{
              appliedCoupon.code
            }}):
          </span>
          <span class="font-sans font-bold">
            -{{ formatPersianNumber(appliedCoupon.discountAmount) }} تومان
          </span>
        </div>
        <div class="flex justify-between items-center text-xs">
          <span class="text-stone-400">
            {{ checkoutCopy.shippingCostLabel }}
          </span>
          <span
            v-if="destination === 'other'"
            class="text-amber-400 font-bold text-[10px] sm:text-[11px] bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md"
          >
            پس‌پرداخت (بر اساس نرخ شرکت پست)
          </span>
          <span
            v-else-if="tehranZone === 'other_tehran'"
            class="font-sans font-bold text-stone-200"
          >
            {{ formatPersianNumber(tehranDeliveryFee) }} تومان
          </span>
          <span
            v-else
            class="font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md"
          >
            رایگان
          </span>
        </div>
        <div
          class="border-t border-stone-800/80 pt-2 flex justify-between items-center text-gold-500 font-black text-sm"
        >
          <span>{{ checkoutCopy.finalPayableLabel }}</span>
          <span class="font-sans">
            {{ formatPersianNumber(payableFinalPrice) }} تومان
          </span>
        </div>
      </div>
    </div>

    <!-- ۸. دکمه‌های پایین فرم -->
    <div
      class="border-t border-stone-800/80 pt-3 mt-4 flex justify-between items-center"
    >
      <div class="text-right">
        <span class="text-[10px] text-stone-500 block font-bold">
          {{ checkoutCopy.payableAmountPrefix }}
        </span>
        <span class="text-sm font-black text-gold-500 font-sans">
          {{ formatPersianNumber(payableFinalPrice) }} تومان
        </span>
      </div>
      <div class="flex gap-2">
        <BaseButton
          v-if="!isLoggedIn"
          type="button"
          variant="ghost"
          class="text-stone-400 hover:text-stone-200 text-xs"
          @click="emit('back')"
        >
          {{ checkoutCopy.backButton }}
        </BaseButton>
        <BaseButton
          type="submit"
          :disabled="isSubmitting"
          class="bg-gold-500 hover:bg-gold-600 text-stone-950 font-bold px-5 py-2.5 rounded-xl text-xs"
        >
          <span v-if="isSubmitting" class="flex items-center gap-1.5">
            <Loader2 class="w-4 h-4 animate-spin" />
            {{ checkoutCopy.submittingButton }}
          </span>
          <span v-else>
            {{
              isLoggedIn
                ? checkoutCopy.completeOrderButton
                : checkoutCopy.getOtpCodeButton
            }}
          </span>
        </BaseButton>
      </div>
    </div>
  </form>
</template>
