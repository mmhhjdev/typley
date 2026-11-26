'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useApp } from '@/components/providers/AppProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  getRemainingCooldownSeconds,
  isCompleteOtp,
  isValidEmail,
  normalizeEmailInput,
  OTP_RESEND_COOLDOWN_SECONDS,
} from '@/lib/supabase/auth-helpers';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { OtpBoxes } from './OtpBoxes';

export function VerifyOtpClient() {
  const { t, pushToast } = useApp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get('email') ?? '';

  const [email, setEmail] = useState(initialEmail);
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSentMs, setLastSentMs] = useState<number>(() => Date.now());
  const [cooldown, setCooldown] = useState<number>(OTP_RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCooldown(getRemainingCooldownSeconds(lastSentMs));
    }, 1000);
    return () => window.clearInterval(id);
  }, [lastSentMs]);

  const submitOtp = useCallback(
    async (codeToVerify: string) => {
      const cleanEmail = normalizeEmailInput(email);
      if (!isValidEmail(cleanEmail) || !isCompleteOtp(codeToVerify)) {
        setErrorMsg(t.auth.genericInvalidOtp);
        return;
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setErrorMsg(t.auth.supabaseNotConfigured);
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      try {
        const { error } = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: codeToVerify,
          type: 'email',
        });
        if (error) {
          setErrorMsg(t.auth.genericInvalidOtp);
        } else {
          router.push('/dashboard/');
        }
      } catch {
        setErrorMsg(t.auth.genericInvalidOtp);
      } finally {
        setLoading(false);
      }
    },
    [email, router, t.auth.genericInvalidOtp, t.auth.supabaseNotConfigured]
  );

  const handleResend = async () => {
    if (cooldown > 0) return;
    const cleanEmail = normalizeEmailInput(email);
    if (!isValidEmail(cleanEmail)) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setLastSentMs(Date.now());
    setCooldown(OTP_RESEND_COOLDOWN_SECONDS);
    await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: { shouldCreateUser: true },
    });
    pushToast({ message: t.auth.genericOtpNotice });
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <Card className="rounded-[20px]">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{t.auth.verifyTitle}</CardTitle>
          <p className="text-xs text-[var(--text-muted)]">
            {t.auth.otpSentDesc}
          </p>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <label
              htmlFor="verify-email"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              {t.auth.emailLabel}
            </label>
            <Input
              id="verify-email"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <OtpBoxes
            value={token}
            onChange={setToken}
            onComplete={(code) => void submitOtp(code)}
            disabled={loading}
          />

          {errorMsg && (
            <p role="alert" className="text-center text-xs text-[#DC2626]">
              {errorMsg}
            </p>
          )}

          <Button
            type="button"
            className="w-full"
            disabled={loading || !isCompleteOtp(token)}
            onClick={() => void submitOtp(token)}
          >
            {loading ? t.common.loading : t.auth.verifyBtn}
          </Button>

          <div className="text-center">
            <button
              type="button"
              disabled={cooldown > 0}
              onClick={handleResend}
              className="text-xs font-medium text-[var(--brand-orange-text)] disabled:text-[var(--text-muted)] cursor-pointer disabled:cursor-not-allowed"
            >
              {cooldown > 0
                ? t.auth.resendIn.replace('{seconds}', String(cooldown))
                : t.auth.resendBtn}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
