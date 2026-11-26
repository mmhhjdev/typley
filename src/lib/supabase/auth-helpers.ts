import { toEnglishDigits } from '@/lib/scoring/persian';

export const OTP_LENGTH = 6;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;
export const MIN_PASSWORD_LENGTH = 12;

export function normalizeEmailInput(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmailInput(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized);
}

export function normalizeOtpToken(raw: string): string {
  return toEnglishDigits(raw).replace(/\D/g, '').slice(0, OTP_LENGTH);
}

export function isCompleteOtp(token: string): boolean {
  return /^\d{6}$/.test(normalizeOtpToken(token));
}

export function getRemainingCooldownSeconds(
  lastSentAtMs: number | null,
  nowMs: number = Date.now(),
  cooldownSeconds: number = OTP_RESEND_COOLDOWN_SECONDS
): number {
  if (!lastSentAtMs) return 0;
  const elapsedSeconds = Math.floor((nowMs - lastSentAtMs) / 1000);
  return Math.max(0, cooldownSeconds - elapsedSeconds);
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  meetsMinimumLength: boolean;
  hasLower: boolean;
  hasUpper: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const meetsMinimumLength = password.length >= MIN_PASSWORD_LENGTH;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  let score = 0;
  if (meetsMinimumLength) score += 1;
  if (hasLower && hasUpper) score += 1;
  if (hasNumber) score += 1;
  if (hasSymbol || password.length >= 16) score += 1;

  return {
    score: Math.min(4, score) as PasswordStrength['score'],
    meetsMinimumLength,
    hasLower,
    hasUpper,
    hasNumber,
    hasSymbol,
  };
}

/**
 * Maps auth errors to generic non-enumerating messages so email addresses cannot be probed.
 */
export function getGenericAuthErrorKey(
  context: 'otp_request' | 'otp_verify' | 'password_login' | 'oauth'
): string {
  switch (context) {
    case 'otp_request':
      return 'auth_generic_otp_sent_or_retry';
    case 'otp_verify':
      return 'auth_generic_invalid_otp';
    case 'password_login':
      return 'auth_generic_invalid_credentials';
    case 'oauth':
      return 'auth_generic_oauth_error';
  }
}
