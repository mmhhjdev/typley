import { describe, expect, it } from 'vitest';
import {
  compareTypedChar,
  formatJalaliDate,
  normalizePersianForMatching,
  ZWNJ,
} from '@/lib/scoring/persian';

describe('Persian matching normalization and ZWNJ', () => {
  it('normalizes Arabic kaf/yeh/teh-marbuta only when enabled', () => {
    expect(normalizePersianForMatching('علي كتاب مدرسة')).toBe('علی کتاب مدرسه');
    expect(compareTypedChar('ی', 'ي', true)).toBe(true);
    expect(compareTypedChar('ک', 'ك', true)).toBe(true);
    expect(compareTypedChar('ه', 'ة', true)).toBe(true);
    expect(compareTypedChar('ی', 'ي', false)).toBe(false);
  });

  it('matches ZWNJ strictly and never confuses with regular space', () => {
    expect(compareTypedChar(ZWNJ, ZWNJ, true)).toBe(true);
    expect(compareTypedChar(ZWNJ, ' ', true)).toBe(false);
  });

  it('formats Jalali dates for Persian locale', () => {
    const formatted = formatJalaliDate(new Date('2026-03-21T12:00:00Z'), 'fa');
    expect(formatted).toContain('فروردین');
  });
});
