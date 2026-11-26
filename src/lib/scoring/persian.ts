import { toJalaali } from 'jalaali-js';

export const ZWNJ = '\u200C';

/**
 * Normalizes Arabic variants of Persian letters for MATCHING ONLY.
 * Never alter displayed source text with this function.
 * - ي / ى -> ی
 * - ك -> ک
 * - ة -> ه
 */
export function normalizePersianForMatching(input: string): string {
  return input
    .replace(/\u064A/g, '\u06CC') // ي -> ی
    .replace(/\u0649/g, '\u06CC') // ى -> ی
    .replace(/\u0643/g, '\u06A9') // ك -> ک
    .replace(/\u0629/g, '\u0647'); // ة -> ه
}

export function compareTypedChar(
  expectedChar: string,
  actualChar: string,
  normalizePersian: boolean
): boolean {
  if (expectedChar === actualChar) return true;
  if (!normalizePersian) return false;
  return (
    normalizePersianForMatching(expectedChar) ===
    normalizePersianForMatching(actualChar)
  );
}

export function toPersianDigits(value: string | number): string {
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => persianDigits[Number(d)] ?? d);
}

export function toEnglishDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

const JALALI_MONTHS_FA = [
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
];

export function formatJalaliDate(
  dateInput: string | Date,
  locale: 'fa' | 'en' = 'fa'
): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '';

  if (locale === 'en') {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  const { jy, jm, jd } = toJalaali(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate()
  );
  const monthName = JALALI_MONTHS_FA[jm - 1] ?? String(jm);
  return `${toPersianDigits(jd)} ${monthName} ${toPersianDigits(jy)}`;
}

export function toJalaliKey(date: Date): string {
  const { jy, jm, jd } = toJalaali(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate()
  );
  return `${jy}-${String(jm).padStart(2, '0')}-${String(jd).padStart(2, '0')}`;
}
