import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function toEnglishDigits(str: string): string {
  return str
    .replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1632));
}

export function toPersianDigits(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return str.replace(/[0-9]/g, (d) => persianDigits[parseInt(d, 10)] ?? d);
}

export function normalizeTextInput(val: unknown): string {
  if (typeof val !== 'string') return '';
  return toEnglishDigits(val.normalize('NFKC')).trim();
}

export function normalizeMultilineTextInput(val: unknown): string {
  if (typeof val !== 'string') return '';
  return val.normalize('NFKC').trim();
}

export function normalizePhone(phone: unknown): string {
  if (typeof phone !== 'string') return '';
  return toEnglishDigits(phone.normalize('NFKC').trim()).replace(/[^0-9]/g, '');
}

export function isValidIranianPhone(phone: string | null | undefined): boolean {
  if (!phone) return false;
  const normalized = normalizePhone(phone);
  return /^09[0-9]{9}$/.test(normalized);
}

export function normalizeNumericInput(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && !Number.isNaN(val)) return val;
  if (typeof val === 'string') {
    const cleaned = toEnglishDigits(val.normalize('NFKC')).replace(/[^0-9.-]/g, '');
    if (!cleaned) return fallback;
    const parsed = Number(cleaned);
    return Number.isNaN(parsed) ? fallback : parsed;
  }
  return fallback;
}

export function formatPersianNumber(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '';
  const num = typeof value === 'number' ? value : Number(toEnglishDigits(String(value)).replace(/,/g, ''));
  if (!Number.isNaN(num)) {
    return toPersianDigits(num.toLocaleString('en-US'));
  }
  return toPersianDigits(value);
}

export function formatPersianPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  return toPersianDigits(normalizePhone(phone));
}

export function extractErrorMessage(err: unknown, fallback: string): string {
  if (typeof err === 'object' && err !== null) {
    if ('data' in err && typeof err.data === 'object' && err.data !== null) {
      if (
        'statusMessage' in err.data &&
        typeof err.data.statusMessage === 'string' &&
        err.data.statusMessage.trim() !== ''
      ) {
        return err.data.statusMessage;
      }
      if (
        'message' in err.data &&
        typeof err.data.message === 'string' &&
        err.data.message.trim() !== ''
      ) {
        return err.data.message;
      }
    }
    if (
      'statusMessage' in err &&
      typeof err.statusMessage === 'string' &&
      err.statusMessage.trim() !== ''
    ) {
      return err.statusMessage;
    }
    if (
      'message' in err &&
      typeof err.message === 'string' &&
      err.message.trim() !== ''
    ) {
      return err.message;
    }
  }
  if (err instanceof Error && err.message.trim() !== '') {
    return err.message;
  }
  return fallback;
}
