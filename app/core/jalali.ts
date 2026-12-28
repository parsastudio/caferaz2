import { toEnglishDigits, toPersianDigits } from './normalizers';
import type { RoastInfo } from '../domain/shared.schema';

function div(a: number, b: number): number {
  return Math.trunc(a / b);
}

function mod(a: number, b: number): number {
  return a - Math.trunc(a / b) * b;
}

function jalCal(jy: number): { leap: number; gy: number; march: number } {
  const breaks = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
    2192, 2262, 2324, 2394, 2456, 3178,
  ];
  const bl = breaks.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = breaks[0]!;
  let jump = 0;

  if (jy < jp || jy >= breaks[bl - 1]!) {
    throw new Error(`Invalid Jalaali year ${jy}`);
  }

  for (let i = 1; i < bl; i += 1) {
    const jm = breaks[i]!;
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) {
    leapJ += 1;
  }
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) {
    n = n - jump + div(jump + 4, 33) * 33;
  }
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) {
    leap = 4;
  }
  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number): number {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number): { gy: number; gm: number; gd: number } {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number): { jy: number; jm: number; jd: number } {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) {
      const jm = 1 + div(k, 31);
      const jd = mod(k, 31) + 1;
      return { jy, jm, jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  const jm = 7 + div(k, 30);
  const jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}

function isLeapJalaaliYear(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

export const JALALI_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

export function getJalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  if (isLeapJalaaliYear(jy)) return 30;
  return 29;
}

export function getJalaliBirthMonth(
  birthDate: string | null | undefined,
): number | null {
  if (!birthDate || !birthDate.trim()) return null;
  const clean = toEnglishDigits(birthDate.trim());
  const match = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (!match) return null;
  const month = parseInt(match[2]!, 10);
  if (Number.isNaN(month) || month < 1 || month > 12) return null;
  return month;
}

export function getCurrentJalaliMonthNumber(todayGregorianStr?: string): number {
  const tehranToday = todayGregorianStr || getTehranTodayString();
  const parts = tehranToday.split('-').map((p) => parseInt(p, 10));
  return toJalaali(parts[0] || 2026, parts[1] || 1, parts[2] || 1).jm;
}

export function isBirthDateInCurrentJalaliMonth(
  birthDate: string | null | undefined,
  todayGregorianStr?: string,
): boolean {
  const birthMonth = getJalaliBirthMonth(birthDate);
  if (birthMonth === null) return false;
  return birthMonth === getCurrentJalaliMonthNumber(todayGregorianStr);
}

function jalaaliMonthLength(jy: number, jm: number): number {
  return getJalaliMonthLength(jy, jm);
}

function extractTehranDateParts(date: Date): {
  gy: number;
  gm: number;
  gd: number;
} | null {
  if (Number.isNaN(date.getTime())) return null;
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
  const parts = formatted.split('-').map((p) => parseInt(p, 10));
  const gy = parts[0];
  const gm = parts[1];
  const gd = parts[2];
  if (!gy || !gm || !gd) return null;
  return { gy, gm, gd };
}

export function toJalaali(
  gy: number,
  gm: number,
  gd: number,
): { jy: number; jm: number; jd: number } {
  const safeYear = Math.min(3500, Math.max(600, gy));
  return d2j(g2d(safeYear, gm, gd));
}

export function toGregorian(
  jy: number,
  jm: number,
  jd: number,
): { gy: number; gm: number; gd: number } {
  return d2g(j2d(jy, jm, jd));
}

export function isValidJalaaliDate(jy: number, jm: number, jd: number): boolean {
  return (
    jy >= -61 &&
    jy <= 3177 &&
    jm >= 1 &&
    jm <= 12 &&
    jd >= 1 &&
    jd <= jalaaliMonthLength(jy, jm)
  );
}

export function parseJalaliString(
  str: string,
): { gy: number; gm: number; gd: number } | null {
  const clean = toEnglishDigits(str.trim());
  const match = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (!match) return null;
  const jy = parseInt(match[1]!, 10);
  const jm = parseInt(match[2]!, 10);
  const jd = parseInt(match[3]!, 10);
  if (!isValidJalaaliDate(jy, jm, jd)) return null;
  return toGregorian(jy, jm, jd);
}

function formatJalaliParts(jy: number, jm: number, jd: number): string {
  const mm = String(jm).padStart(2, '0');
  const dd = String(jd).padStart(2, '0');
  return `${jy}/${mm}/${dd}`;
}

export function formatGregorianToJalaliString(gregorianStr: string | null | undefined): string {
  if (!gregorianStr || !gregorianStr.trim()) return '';
  const clean = toEnglishDigits(gregorianStr.trim());

  const matchYmd = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (matchYmd) {
    const y = parseInt(matchYmd[1]!, 10);
    const m = parseInt(matchYmd[2]!, 10);
    const d = parseInt(matchYmd[3]!, 10);
    if (y < 1700 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return formatJalaliParts(y, m, d);
    }
    if (y >= 1700) {
      const res = toJalaali(y, m, d);
      return formatJalaliParts(res.jy, res.jm, res.jd);
    }
  }

  const d = new Date(clean);
  const tehranParts = extractTehranDateParts(d);
  if (!tehranParts) return clean;

  const res = toJalaali(tehranParts.gy, tehranParts.gm, tehranParts.gd);
  return formatJalaliParts(res.jy, res.jm, res.jd);
}

export function formatPersianJalaliDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  return toPersianDigits(formatGregorianToJalaliString(dateStr));
}

export function getTehranTodayString(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

export function getCurrentTehranYear(): number {
  const todayStr = getTehranTodayString();
  const year = parseInt(todayStr.split('-')[0] || '2026', 10);
  return Number.isNaN(year) ? 2026 : year;
}

export function getCurrentJalaliMonthStartDate(todayGregorianStr?: string): Date {
  const tehranToday = todayGregorianStr || getTehranTodayString();
  const parts = tehranToday.split('-').map((p) => parseInt(p, 10));
  const gy = parts[0] || 2026;
  const gm = parts[1] || 1;
  const gd = parts[2] || 1;

  const { jy, jm } = toJalaali(gy, gm, gd);
  const firstDayGregorian = toGregorian(jy, jm, 1);

  const yyyy = String(firstDayGregorian.gy).padStart(4, '0');
  const mm = String(firstDayGregorian.gm).padStart(2, '0');
  const dd = String(firstDayGregorian.gd).padStart(2, '0');

  return new Date(`${yyyy}-${mm}-${dd}T00:00:00+03:30`);
}

export function calculateGregorianDateFromDaysAgo(
  daysAgo: number,
  todayGregorianStr?: string,
): string {
  const safeDaysAgo = Math.min(3650, Math.max(0, Math.floor(daysAgo)));
  const tehranToday = todayGregorianStr || getTehranTodayString();
  const parts = tehranToday.split('-').map((p) => parseInt(p, 10));
  const gy = parts[0] || 2026;
  const gm = parts[1] || 1;
  const gd = parts[2] || 1;
  const d = new Date(Date.UTC(gy, gm - 1, gd, 12, 0, 0));
  d.setUTCDate(d.getUTCDate() - safeDaysAgo);
  return d.toISOString().slice(0, 10);
}

export function calculateDaysAgoFromGregorian(
  dateStr?: string | null,
  todayGregorianStr?: string,
): number | null {
  if (!dateStr || !dateStr.trim()) return null;
  const clean = toEnglishDigits(dateStr.trim());

  let targetDate: Date | null = null;
  const matchDateOnly = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (matchDateOnly) {
    const y = parseInt(matchDateOnly[1]!, 10);
    const m = parseInt(matchDateOnly[2]!, 10);
    const d = parseInt(matchDateOnly[3]!, 10);
    if (y > 1700) {
      targetDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    } else {
      const parsedJalali = parseJalaliString(clean);
      if (parsedJalali) {
        targetDate = new Date(
          Date.UTC(parsedJalali.gy, parsedJalali.gm - 1, parsedJalali.gd, 12, 0, 0),
        );
      }
    }
  } else {
    const parsed = new Date(clean);
    const tehranParts = extractTehranDateParts(parsed);
    if (tehranParts) {
      targetDate = new Date(
        Date.UTC(tehranParts.gy, tehranParts.gm - 1, tehranParts.gd, 12, 0, 0),
      );
    }
  }

  if (!targetDate) return null;

  const todayStr = todayGregorianStr || getTehranTodayString();
  const parts = todayStr.split('-').map((p) => parseInt(p, 10));
  const ty = parts[0] || 2026;
  const tm = parts[1] || 1;
  const td = parts[2] || 1;
  const todayDate = new Date(Date.UTC(ty, tm - 1, td, 12, 0, 0));

  const diffMs = todayDate.getTime() - targetDate.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function getRoastStatusByDaysAgo(daysAgo: number): {
  label: string;
  isValid: boolean;
} {
  if (daysAgo < 0 || daysAgo > 21) {
    return {
      label: 'بیش از ۲۱ روز (به خریدار نشان داده نمی‌شود)',
      isValid: false,
    };
  }
  if (daysAgo === 0) return { label: 'رست داغ امروز', isValid: true };
  if (daysAgo <= 3) return { label: 'فوق‌العاده تازه (کمتر از ۳ روز)', isValid: true };
  if (daysAgo <= 7) return { label: 'رست تازه هفته جاری', isValid: true };
  return { label: 'رست تازه کارگاه', isValid: true };
}

export function getRoastDateDisplayInfo(
  roastDateStr?: string | null,
  todayGregorianStr?: string,
): RoastInfo | null {
  if (!roastDateStr || !roastDateStr.trim()) return null;

  const daysAgo = calculateDaysAgoFromGregorian(roastDateStr, todayGregorianStr);
  if (daysAgo === null) return null;

  const status = getRoastStatusByDaysAgo(daysAgo);
  if (!status.isValid) return null;

  const formattedDate = formatGregorianToJalaliString(roastDateStr);

  return {
    isFresh: true,
    formattedDate,
    daysAgo,
    freshnessLabel: status.label,
  };
}
