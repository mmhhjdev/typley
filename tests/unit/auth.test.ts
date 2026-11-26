import { describe, expect, it } from 'vitest';
import {
  evaluatePasswordStrength,
  getGenericAuthErrorKey,
  getRemainingCooldownSeconds,
  isCompleteOtp,
  isValidEmail,
  normalizeOtpToken,
} from '@/lib/supabase/auth-helpers';

describe('auth & OTP helpers', () => {
  it('normalizes Persian/Arabic digits in OTP input and validates 6 digits', () => {
    expect(normalizeOtpToken('۱۲۳-۴۵۶')).toBe('123456');
    expect(isCompleteOtp('۱۲۳۴۵۶')).toBe(true);
    expect(isCompleteOtp('12345')).toBe(false);
  });

  it('computes 60-second resend cooldown accurately', () => {
    const start = 1_000_000;
    expect(getRemainingCooldownSeconds(start, start + 15_000)).toBe(45);
    expect(getRemainingCooldownSeconds(start, start + 65_000)).toBe(0);
    expect(getRemainingCooldownSeconds(null, start)).toBe(0);
  });

  it('evaluates password strength with 12-character minimum', () => {
    expect(evaluatePasswordStrength('Short1!').meetsMinimumLength).toBe(false);
    const strong = evaluatePasswordStrength('TyplaySecure#2026');
    expect(strong.meetsMinimumLength).toBe(true);
    expect(strong.score).toBe(4);
  });

  it('validates email format and returns non-enumerating error keys', () => {
    expect(isValidEmail('User@Example.COM ')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(getGenericAuthErrorKey('otp_verify')).toBe('auth_generic_invalid_otp');
  });
});
