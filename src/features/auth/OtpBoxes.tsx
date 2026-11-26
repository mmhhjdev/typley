'use client';

import React, { useRef } from 'react';
import {
  normalizeOtpToken,
  OTP_LENGTH,
} from '@/lib/supabase/auth-helpers';

interface OtpBoxesProps {
  value: string;
  onChange: (next: string) => void;
  onComplete?: (code: string) => void;
  disabled?: boolean;
}

export function OtpBoxes({
  value,
  onChange,
  onComplete,
  disabled = false,
}: OtpBoxesProps) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: OTP_LENGTH }, (_, i) => value[i] ?? '');

  const commit = (nextRaw: string) => {
    const clean = normalizeOtpToken(nextRaw);
    onChange(clean);
    if (clean.length === OTP_LENGTH) {
      onComplete?.(clean);
    }
  };

  const handleInputChange = (idx: number, raw: string) => {
    const cleanChar = normalizeOtpToken(raw);
    if (!cleanChar) {
      const nextArr = [...digits];
      nextArr[idx] = '';
      commit(nextArr.join(''));
      return;
    }

    // Handle multi-char paste or autocomplete into single box
    if (cleanChar.length > 1) {
      commit(cleanChar);
      const focusIdx = Math.min(OTP_LENGTH - 1, cleanChar.length - 1);
      inputsRef.current[focusIdx]?.focus();
      return;
    }

    const nextArr = [...digits];
    nextArr[idx] = cleanChar;
    const joined = nextArr.join('');
    commit(joined);
    if (idx < OTP_LENGTH - 1) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text');
    const clean = normalizeOtpToken(pasted);
    if (clean) {
      commit(clean);
      const targetIdx = Math.min(OTP_LENGTH - 1, clean.length - 1);
      inputsRef.current[targetIdx]?.focus();
    }
  };

  return (
    <div dir="ltr" className="flex items-center justify-center gap-2 sm:gap-3">
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          disabled={disabled}
          value={digit}
          aria-label={`OTP digit ${idx + 1}`}
          onChange={(e) => handleInputChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          className="h-12 w-11 sm:h-14 sm:w-12 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] text-center text-xl font-bold tabular-nums text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)]"
        />
      ))}
    </div>
  );
}
