'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/providers/AppProvider';
import { siteConfig } from '@/config/site';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  isValidEmail,
  normalizeEmailInput,
} from '@/lib/supabase/auth-helpers';
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import { TurnstileWidget, isTurnstileConfigured } from './TurnstileWidget';

export function AuthFormClient({ mode }: { mode: 'login' | 'signup' }) {
  const { t, pushToast } = useApp();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const configured = isSupabaseConfigured();
  const turnstileNeeded = isTurnstileConfigured();

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const cleanEmail = normalizeEmailInput(email);
    if (!isValidEmail(cleanEmail)) {
      setErrorMessage(t.auth.genericInvalidCredentials);
      return;
    }
    if (turnstileNeeded && !captchaToken) {
      setErrorMessage(t.auth.turnstileRequired);
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(t.auth.supabaseNotConfigured);
      return;
    }

    setLoading(true);
    try {
      await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
          captchaToken: captchaToken ?? undefined,
        },
      });
      // Always show generic notice and navigate to verify page to prevent email enumeration
      setStatusMessage(t.auth.genericOtpNotice);
      router.push(`/verify/?email=${encodeURIComponent(cleanEmail)}`);
    } catch {
      setStatusMessage(t.auth.genericOtpNotice);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanEmail = normalizeEmailInput(email);
    if (!isValidEmail(cleanEmail) || password.length < 1) {
      setErrorMessage(t.auth.genericInvalidCredentials);
      return;
    }
    if (turnstileNeeded && !captchaToken) {
      setErrorMessage(t.auth.turnstileRequired);
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(t.auth.supabaseNotConfigured);
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
        options: {
          captchaToken: captchaToken ?? undefined,
        },
      });
      if (error) {
        setErrorMessage(t.auth.genericInvalidCredentials);
      } else {
        router.push('/dashboard/');
      }
    } catch {
      setErrorMessage(t.auth.genericInvalidCredentials);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleOAuth = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      pushToast({ message: t.auth.supabaseNotConfigured, variant: 'error' });
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo:
          typeof window !== 'undefined' ? window.location.origin : siteConfig.url,
      },
    });
    if (error) {
      pushToast({ message: t.auth.genericOauthError, variant: 'error' });
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <Card className="rounded-[20px]">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            {mode === 'signup' ? t.auth.signupTitle : t.auth.loginTitle}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-5">
          {!configured && (
            <div className="rounded-[12px] border border-[var(--border)] bg-[var(--brand-orange-soft)] p-3 text-xs text-[var(--brand-orange-text)]">
              {t.auth.supabaseNotConfigured}
            </div>
          )}

          <Tabs defaultValue="otp">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="otp">{t.auth.otpTab}</TabsTrigger>
              <TabsTrigger value="password">{t.auth.passwordTab}</TabsTrigger>
            </TabsList>

            <TabsContent value="otp">
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="otp-email"
                    className="block text-sm font-medium text-[var(--text)]"
                  >
                    {t.auth.emailLabel}
                  </label>
                  <Input
                    id="otp-email"
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.auth.emailPlaceholder}
                    required
                  />
                </div>

                <TurnstileWidget onVerify={setCaptchaToken} />

                {errorMessage && (
                  <p role="alert" className="text-xs text-[#DC2626]">
                    {errorMessage}
                  </p>
                )}
                {statusMessage && (
                  <p role="status" className="text-xs text-[#16A34A]">
                    {statusMessage}
                  </p>
                )}

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? t.common.loading : t.auth.sendOtp}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="password">
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="pw-email"
                    className="block text-sm font-medium text-[var(--text)]"
                  >
                    {t.auth.emailLabel}
                  </label>
                  <Input
                    id="pw-email"
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.auth.emailPlaceholder}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="pw-password"
                    className="block text-sm font-medium text-[var(--text)]"
                  >
                    {t.auth.passwordLabel}
                  </label>
                  <Input
                    id="pw-password"
                    type="password"
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <TurnstileWidget onVerify={setCaptchaToken} />

                {errorMessage && (
                  <p role="alert" className="text-xs text-[#DC2626]">
                    {errorMessage}
                  </p>
                )}

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? t.common.loading : t.auth.signInPassword}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="relative flex items-center justify-center">
            <span className="h-px w-full bg-[var(--border)]" />
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={handleGoogleOAuth}
          >
            {t.auth.googleSignIn}
          </Button>

          <div className="text-center text-xs text-[var(--text-muted)]">
            {mode === 'login' ? (
              <Link href="/signup/" className="hover:text-[var(--brand-orange-text)]">
                {t.auth.noAccountLink}
              </Link>
            ) : (
              <Link href="/login/" className="hover:text-[var(--brand-orange-text)]">
                {t.auth.hasAccountLink}
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
