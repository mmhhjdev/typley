'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { useApp } from '@/components/providers/AppProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  clearGuestResults,
  getGuestResults,
  getStoredGameScores,
  getStoredLessonProgress,
} from '@/lib/storage/local';
import {
  evaluatePasswordStrength,
  isCompleteOtp,
  isValidEmail,
  MIN_PASSWORD_LENGTH,
} from '@/lib/supabase/auth-helpers';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type {
  LengthBucket,
  TestResultRecord,
  TextLanguage,
} from '@/lib/supabase/types';
import { WpmChart } from '@/features/typing/WpmChart';
import { formatJalaliDate } from '@/lib/scoring/persian';

const AVATAR_COLORS = [
  '#FF7A1A',
  '#E8650B',
  '#16A34A',
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#0F766E',
  '#1C1917',
];

function generateRecoveryCodes(): string[] {
  const codes: string[] = [];
  for (let i = 0; i < 6; i++) {
    const partA = Math.random().toString(36).slice(2, 6).toUpperCase();
    const partB = Math.random().toString(36).slice(2, 6).toUpperCase();
    codes.push(`${partA}-${partB}`);
  }
  return codes;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function ProfileClient() {
  const {
    t,
    locale,
    user,
    profile,
    refreshProfile,
    signOut,
    appearance,
    updateAppearance,
    typingSettings,
    updateTypingSettings,
    notificationSettings,
    updateNotificationSettings,
    pushToast,
  } = useApp();

  // Profile fields
  const [displayName, setDisplayName] = useState(
    profile?.display_name ?? 'کاربر تایپلی'
  );
  const [avatarColor, setAvatarColor] = useState(
    profile?.avatar_color ?? '#FF7A1A'
  );
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Stats
  const [results, setResults] = useState<TestResultRecord[]>([]);

  // Security states
  const [newPassword, setNewPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [mfaFactors, setMfaFactors] = useState<
    Array<{ id: string; status: string }>
  >([]);
  const [mfaEnrollData, setMfaEnrollData] = useState<{
    factorId: string;
    qrDataUrl: string;
    secret: string;
  } | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);

  const [newEmail, setNewEmail] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [emailStep, setEmailStep] = useState<'idle' | 'sent'>('idle');
  const [deleteConfirm, setDeleteConfirm] = useState('');

  // Push subscription state
  const [pushSubscribed, setPushSubscribed] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name);
      setAvatarColor(profile.avatar_color);
      setBio(profile.bio);
    }
  }, [profile]);

  const loadAccountData = useCallback(async () => {
    const localGuest = getGuestResults();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) {
      setResults(localGuest);
      return;
    }

    const { data: resRows } = await supabase
      .from('test_results')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(200);
    setResults((resRows as TestResultRecord[]) ?? localGuest);

    const { data: factorData } = await supabase.auth.mfa.listFactors();
    setMfaFactors(
      (factorData?.totp ?? []).map((f) => ({ id: f.id, status: f.status }))
    );

    const { data: pushRows } = await supabase
      .from('push_subscriptions')
      .select('id')
      .eq('user_id', user.id);
    setPushSubscribed((pushRows?.length ?? 0) > 0);
  }, [user]);

  useEffect(() => {
    void loadAccountData();
  }, [loadAccountData]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (trimmed.length < 2 || trimmed.length > 40) {
      pushToast({ message: t.profile.displayName, variant: 'error' });
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;

    setSavingProfile(true);
    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      display_name: trimmed,
      avatar_color: avatarColor,
      bio: bio.trim().slice(0, 280),
      locale,
      theme: appearance.theme,
    });
    setSavingProfile(false);

    if (error) {
      pushToast({ message: t.common.error, variant: 'error' });
    } else {
      await refreshProfile();
      pushToast({ message: t.common.saved, variant: 'success' });
    }
  };

  const pwStrength = evaluatePasswordStrength(newPassword);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwStrength.meetsMinimumLength) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    setPasswordLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPasswordLoading(false);
    if (error) {
      pushToast({ message: t.common.error, variant: 'error' });
    } else {
      setNewPassword('');
      pushToast({ message: t.common.saved, variant: 'success' });
    }
  };

  const handleStartMfaEnroll = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName: 'Typlay Authenticator',
    });
    if (error || !data) {
      pushToast({ message: t.common.error, variant: 'error' });
      return;
    }
    const qrDataUrl = await QRCode.toDataURL(data.totp.uri, { width: 200 });
    setMfaEnrollData({
      factorId: data.id,
      qrDataUrl,
      secret: data.totp.secret,
    });
  };

  const handleVerifyMfaEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaEnrollData || !isCompleteOtp(mfaCode)) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const { data: challengeData, error: challengeErr } =
      await supabase.auth.mfa.challenge({ factorId: mfaEnrollData.factorId });
    if (challengeErr || !challengeData) {
      pushToast({ message: t.common.error, variant: 'error' });
      return;
    }

    const { error: verifyErr } = await supabase.auth.mfa.verify({
      factorId: mfaEnrollData.factorId,
      challengeId: challengeData.id,
      code: mfaCode,
    });
    if (verifyErr) {
      pushToast({ message: t.auth.genericInvalidOtp, variant: 'error' });
      return;
    }

    setRecoveryCodes(generateRecoveryCodes());
    setMfaEnrollData(null);
    setMfaCode('');
    await loadAccountData();
    pushToast({ message: t.common.saved, variant: 'success' });
  };

  const handleDisableMfa = async (factorId: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    if (!error) {
      await loadAccountData();
      pushToast({ message: t.common.saved });
    }
  };

  const handleSignOutAll = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut({ scope: 'global' });
    pushToast({ message: t.common.saved });
  };

  const handleRequestEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(newEmail)) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.auth.updateUser({
      email: newEmail.trim().toLowerCase(),
    });
    if (error) {
      pushToast({ message: t.common.error, variant: 'error' });
    } else {
      setEmailStep('sent');
      pushToast({ message: t.auth.genericOtpNotice });
    }
  };

  const handleVerifyEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCompleteOtp(emailOtp)) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.auth.verifyOtp({
      email: newEmail.trim().toLowerCase(),
      token: emailOtp,
      type: 'email_change',
    });
    if (error) {
      pushToast({ message: t.auth.genericInvalidOtp, variant: 'error' });
    } else {
      setEmailStep('idle');
      setNewEmail('');
      setEmailOtp('');
      pushToast({ message: t.common.saved, variant: 'success' });
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm.trim() !== t.profile.security.deleteConfirmWord) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    const { error } = await supabase.rpc('delete_own_account');
    if (error) {
      pushToast({ message: t.common.error, variant: 'error' });
      return;
    }
    clearGuestResults();
    await signOut();
  };

  const handleToggleWebPush = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;

    if (pushSubscribed) {
      await supabase
        .from('push_subscriptions')
        .delete()
        .eq('user_id', user.id);
      setPushSubscribed(false);
      pushToast({ message: t.common.saved });
      return;
    }

    if (
      typeof window === 'undefined' ||
      !('Notification' in window) ||
      !('serviceWorker' in navigator)
    ) {
      pushToast({ message: t.common.error, variant: 'error' });
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      pushToast({ message: t.common.error, variant: 'error' });
      return;
    }

    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
    if (!vapidKey) {
      pushToast({ message: t.common.error, variant: 'error' });
      return;
    }

    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidKey) as BufferSource,
    });

    const json = sub.toJSON();
    await supabase.from('push_subscriptions').upsert({
      user_id: user.id,
      endpoint: sub.endpoint,
      p256dh: json.keys?.p256dh ?? '',
      auth: json.keys?.auth ?? '',
    });
    setPushSubscribed(true);
    pushToast({ message: t.common.saved, variant: 'success' });
  };

  const exportCsv = () => {
    const headers = [
      'created_at',
      'language',
      'length_bucket',
      'net_wpm',
      'gross_wpm',
      'accuracy',
      'errors',
      'elapsed_ms',
      'stars',
    ];
    const rows = results.map((r) =>
      [
        r.created_at,
        r.language,
        r.length_bucket,
        r.net_wpm,
        r.gross_wpm,
        r.accuracy,
        r.errors,
        r.elapsed_ms,
        r.stars,
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'typlay-results.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      typingSettings,
      notificationSettings,
      results,
      lessonProgress: getStoredLessonProgress(),
      gameScores: getStoredGameScores(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'typlay-export.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleClearAccountHistory = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    await supabase.from('test_results').delete().eq('user_id', user.id);
    setResults([]);
    pushToast({ message: t.common.saved });
  };

  const statsSummary = useMemo(() => {
    const total = results.length;
    const avgWpm =
      total > 0
        ? Math.round(results.reduce((a, r) => a + r.net_wpm, 0) / total)
        : 0;
    const bestWpm = total > 0 ? Math.max(...results.map((r) => r.net_wpm)) : 0;
    return { total, avgWpm, bestWpm };
  }, [results]);

  const statsSeries = useMemo(
    () =>
      [...results]
        .slice(0, 15)
        .reverse()
        .map((r, idx) => ({
          second: idx + 1,
          label: formatJalaliDate(r.created_at, locale),
          netWpm: r.net_wpm,
          grossWpm: r.gross_wpm,
          accuracy: r.accuracy,
        })),
    [locale, results]
  );

  const activeSessionUa =
    typeof navigator !== 'undefined' ? navigator.userAgent : '';

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
          {t.profile.title}
        </h1>
        {user ? (
          <Button type="button" variant="outline" size="sm" onClick={signOut}>
            {t.nav.logout}
          </Button>
        ) : (
          <Button asChild size="sm">
            <Link href="/login/">{t.nav.login}</Link>
          </Button>
        )}
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="w-full justify-start">
          <TabsTrigger value="profile">{t.profile.tabs.profile}</TabsTrigger>
          <TabsTrigger value="stats">{t.profile.tabs.stats}</TabsTrigger>
          <TabsTrigger value="security">{t.profile.tabs.security}</TabsTrigger>
          <TabsTrigger value="typing">{t.profile.tabs.typing}</TabsTrigger>
          <TabsTrigger value="appearance">{t.profile.tabs.appearance}</TabsTrigger>
          <TabsTrigger value="notifications">
            {t.profile.tabs.notifications}
          </TabsTrigger>
          <TabsTrigger value="data">{t.profile.tabs.data}</TabsTrigger>
        </TabsList>

        {/* 1. Profile Tab */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>{t.profile.tabs.profile}</CardTitle>
            </CardHeader>
            <CardContent>
              {!user ? (
                <p className="text-sm text-[var(--text-muted)]">
                  {t.dashboard.loginPrompt}
                </p>
              ) : (
                <form onSubmit={handleSaveProfile} className="space-y-4 max-w-lg">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="prof-name"
                      className="block text-sm font-medium"
                    >
                      {t.profile.displayName}
                    </label>
                    <Input
                      id="prof-name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      minLength={2}
                      maxLength={40}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-sm font-medium">
                      {t.profile.avatarColor}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {AVATAR_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setAvatarColor(color)}
                          aria-label={color}
                          className={`h-9 w-9 rounded-full border-2 cursor-pointer ${
                            avatarColor === color
                              ? 'border-[var(--text)] scale-105'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="prof-bio"
                      className="block text-sm font-medium"
                    >
                      {t.profile.bio}
                    </label>
                    <Textarea
                      id="prof-bio"
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      maxLength={280}
                    />
                  </div>

                  <Button type="submit" disabled={savingProfile}>
                    {savingProfile ? t.common.saving : t.common.save}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2. Stats Tab */}
        <TabsContent value="stats">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <CardTitle>{t.profile.tabs.stats}</CardTitle>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={exportCsv}>
                  {t.profile.exportCsv}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={exportJson}>
                  {t.profile.exportJson}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-[12px] border border-[var(--border)] p-4">
                  <div className="text-xs text-[var(--text-muted)]">
                    {t.dashboard.totalTests}
                  </div>
                  <div className="text-2xl font-bold tabular-nums mt-1">
                    {statsSummary.total}
                  </div>
                </div>
                <div className="rounded-[12px] border border-[var(--border)] p-4">
                  <div className="text-xs text-[var(--text-muted)]">
                    {t.dashboard.averageWpm}
                  </div>
                  <div className="text-2xl font-bold tabular-nums mt-1">
                    {statsSummary.avgWpm}
                  </div>
                </div>
                <div className="rounded-[12px] border border-[var(--border)] p-4">
                  <div className="text-xs text-[var(--text-muted)]">
                    {t.dashboard.bestWpm}
                  </div>
                  <div className="text-2xl font-bold tabular-nums mt-1 text-[var(--brand-orange-text)]">
                    {statsSummary.bestWpm}
                  </div>
                </div>
              </div>
              <WpmChart
                data={statsSeries}
                netLabel={t.test.netWpm}
                grossLabel={t.test.grossWpm}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3. Security Tab */}
        <TabsContent value="security">
          {!user ? (
            <Card className="p-6">
              <p className="text-sm text-[var(--text-muted)]">
                {t.dashboard.loginPrompt}
              </p>
            </Card>
          ) : (
            <div className="space-y-6">
              {/* Change Password */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {t.profile.security.changePassword}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form
                    onSubmit={handleChangePassword}
                    className="space-y-3 max-w-md"
                  >
                    <Input
                      type="password"
                      dir="ltr"
                      minLength={MIN_PASSWORD_LENGTH}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={t.profile.security.newPassword}
                      aria-label={t.profile.security.newPassword}
                    />
                    <div className="space-y-1">
                      <div className="h-2 w-full rounded-full bg-[var(--border)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--brand-orange)] transition-all"
                          style={{ width: `${(pwStrength.score / 4) * 100}%` }}
                        />
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">
                        {t.profile.security.strengthLabels[pwStrength.score]}
                      </p>
                    </div>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={!pwStrength.meetsMinimumLength || passwordLoading}
                    >
                      {t.common.save}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {/* TOTP MFA */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {t.profile.security.mfaTitle}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {mfaFactors.some((f) => f.status === 'verified') ? (
                    <div className="space-y-3">
                      {mfaFactors
                        .filter((f) => f.status === 'verified')
                        .map((f) => (
                          <div
                            key={f.id}
                            className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--border)] p-3"
                          >
                            <span className="text-sm font-medium text-[#16A34A]">
                              TOTP فعال است
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => handleDisableMfa(f.id)}
                            >
                              {t.profile.security.mfaDisable}
                            </Button>
                          </div>
                        ))}
                    </div>
                  ) : mfaEnrollData ? (
                    <form
                      onSubmit={handleVerifyMfaEnroll}
                      className="space-y-4 max-w-sm"
                    >
                      <p className="text-xs text-[var(--text-muted)]">
                        {t.profile.security.mfaScanQr}
                      </p>
                      <img
                        src={mfaEnrollData.qrDataUrl}
                        alt="TOTP QR Code"
                        width={180}
                        height={180}
                        className="rounded-[12px] border border-[var(--border)] bg-white p-2"
                      />
                      <code className="block rounded-[8px] bg-[var(--surface-muted)] p-2 text-xs font-mono break-all">
                        {mfaEnrollData.secret}
                      </code>
                      <Input
                        dir="ltr"
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value)}
                        placeholder={t.profile.security.mfaCodeLabel}
                      />
                      <Button type="submit" size="sm">
                        {t.auth.verifyBtn}
                      </Button>
                    </form>
                  ) : (
                    <Button type="button" size="sm" onClick={handleStartMfaEnroll}>
                      {t.profile.security.mfaEnable}
                    </Button>
                  )}

                  {recoveryCodes.length > 0 && (
                    <div className="rounded-[12px] border border-[var(--border)] bg-[var(--brand-orange-soft)] p-4 space-y-2">
                      <div className="text-xs font-semibold text-[var(--brand-orange-text)]">
                        {t.profile.security.recoveryCodesTitle}
                      </div>
                      <div
                        dir="ltr"
                        className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-xs"
                      >
                        {recoveryCodes.map((code) => (
                          <span
                            key={code}
                            className="rounded bg-[var(--surface)] px-2 py-1 text-center"
                          >
                            {code}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Active Sessions */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {t.profile.security.sessionsTitle}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-[12px] border border-[var(--border)] p-3 text-xs space-y-1">
                    <div className="font-medium text-[var(--text)]">
                      {user.email}
                    </div>
                    <div className="text-[var(--text-muted)] break-all">
                      {activeSessionUa}
                    </div>
                    <div className="text-[var(--text-muted)]">
                      {formatJalaliDate(
                        user.last_sign_in_at ?? new Date().toISOString(),
                        locale
                      )}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSignOutAll}
                  >
                    {t.profile.security.signOutAll}
                  </Button>
                </CardContent>
              </Card>

              {/* Change Email */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {t.profile.security.changeEmailTitle}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 max-w-md">
                  {emailStep === 'idle' ? (
                    <form onSubmit={handleRequestEmailChange} className="space-y-3">
                      <Input
                        type="email"
                        dir="ltr"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder={t.profile.security.newEmailLabel}
                      />
                      <Button type="submit" size="sm">
                        {t.profile.security.sendEmailOtp}
                      </Button>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyEmailChange} className="space-y-3">
                      <Input
                        dir="ltr"
                        value={emailOtp}
                        onChange={(e) => setEmailOtp(e.target.value)}
                        placeholder={t.auth.otpPlaceholder}
                      />
                      <Button type="submit" size="sm">
                        {t.auth.verifyBtn}
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>

              {/* Delete Account */}
              <Card className="border-[#DC2626]/40">
                <CardHeader>
                  <CardTitle className="text-base text-[#DC2626]">
                    {t.profile.security.deleteAccountTitle}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 max-w-md">
                  <p className="text-xs text-[var(--text-muted)]">
                    {t.profile.security.deleteWarning}
                  </p>
                  <p className="text-xs font-medium text-[var(--text)]">
                    {t.profile.security.deleteConfirmPrompt}
                  </p>
                  <Input
                    value={deleteConfirm}
                    onChange={(e) => setDeleteConfirm(e.target.value)}
                    placeholder={t.profile.security.deleteConfirmWord}
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={
                      deleteConfirm.trim() !== t.profile.security.deleteConfirmWord
                    }
                    onClick={handleDeleteAccount}
                  >
                    {t.profile.security.deleteBtn}
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* 4. Typing Settings Tab */}
        <TabsContent value="typing">
          <Card>
            <CardHeader>
              <CardTitle>{t.profile.tabs.typing}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 max-w-lg text-sm">
              <div className="space-y-1.5">
                <label className="block font-medium">
                  {t.profile.typingPrefs.defaultLanguage}
                </label>
                <Select
                  value={typingSettings.defaultLanguage}
                  onChange={(e) =>
                    updateTypingSettings({
                      defaultLanguage: e.target.value as TextLanguage,
                    })
                  }
                >
                  <option value="fa">{t.common.persian}</option>
                  <option value="en">{t.common.english}</option>
                  <option value="mixed">{t.common.mixed}</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="block font-medium">
                  {t.profile.typingPrefs.defaultLength}
                </label>
                <Select
                  value={typingSettings.defaultLength}
                  onChange={(e) =>
                    updateTypingSettings({
                      defaultLength: e.target.value as LengthBucket,
                    })
                  }
                >
                  <option value="short">{t.common.short}</option>
                  <option value="medium">{t.common.medium}</option>
                  <option value="long">{t.common.long}</option>
                </Select>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span>{t.profile.typingPrefs.virtualKeyboard}</span>
                <Switch
                  checked={typingSettings.virtualKeyboard}
                  onCheckedChange={(v) =>
                    updateTypingSettings({ virtualKeyboard: v })
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <span>{t.profile.typingPrefs.clickSound}</span>
                <Switch
                  checked={typingSettings.clickSound}
                  onCheckedChange={(v) =>
                    updateTypingSettings({ clickSound: v })
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <span>{t.profile.typingPrefs.allowErrorCorrection}</span>
                <Switch
                  checked={typingSettings.allowErrorCorrection}
                  onCheckedChange={(v) =>
                    updateTypingSettings({ allowErrorCorrection: v })
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <span>{t.profile.typingPrefs.persianNormalization}</span>
                <Switch
                  checked={typingSettings.persianNormalization}
                  onCheckedChange={(v) =>
                    updateTypingSettings({ persianNormalization: v })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 5. Appearance Tab */}
        <TabsContent value="appearance">
          <Card>
            <CardHeader>
              <CardTitle>{t.profile.tabs.appearance}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 max-w-lg text-sm">
              <div className="space-y-1.5">
                <label className="block font-medium">
                  {t.profile.appearancePrefs.theme}
                </label>
                <Select
                  value={appearance.theme}
                  onChange={(e) =>
                    updateAppearance({
                      theme: e.target.value as 'light' | 'dark',
                    })
                  }
                >
                  <option value="light">{t.common.lightTheme}</option>
                  <option value="dark">{t.common.darkTheme}</option>
                </Select>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span>{t.profile.appearancePrefs.backgroundPattern}</span>
                <Switch
                  checked={appearance.backgroundPattern}
                  onCheckedChange={(v) =>
                    updateAppearance({ backgroundPattern: v })
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <span>{t.profile.appearancePrefs.reducedMotion}</span>
                <Switch
                  checked={appearance.reducedMotion}
                  onCheckedChange={(v) =>
                    updateAppearance({ reducedMotion: v })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 6. Notifications Tab */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>{t.profile.tabs.notifications}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 max-w-lg text-sm">
              <div className="flex items-center justify-between gap-4">
                <span>{t.profile.notificationsPrefs.dailyReminder}</span>
                <Switch
                  checked={notificationSettings.dailyReminderEnabled}
                  onCheckedChange={(v) =>
                    updateNotificationSettings({ dailyReminderEnabled: v })
                  }
                />
              </div>

              {notificationSettings.dailyReminderEnabled && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    {t.profile.notificationsPrefs.reminderTime}
                  </label>
                  <Input
                    type="time"
                    dir="ltr"
                    value={notificationSettings.dailyReminderTime}
                    onChange={(e) =>
                      updateNotificationSettings({
                        dailyReminderTime: e.target.value,
                      })
                    }
                    className="w-40"
                  />
                </div>
              )}

              <div className="flex items-center justify-between gap-4">
                <span>{t.profile.notificationsPrefs.raceInvitations}</span>
                <Switch
                  checked={notificationSettings.raceInvitations}
                  onCheckedChange={(v) =>
                    updateNotificationSettings({ raceInvitations: v })
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <span>{t.profile.notificationsPrefs.weeklyReport}</span>
                <Switch
                  checked={notificationSettings.weeklyReportEmail}
                  onCheckedChange={(v) =>
                    updateNotificationSettings({ weeklyReportEmail: v })
                  }
                />
              </div>

              <div className="border-t border-[var(--border)] pt-4 space-y-3">
                <div className="font-medium">
                  {t.profile.notificationsPrefs.webPushTitle}
                </div>
                <p className="rounded-[12px] border border-[var(--border)] bg-[var(--brand-orange-soft)] p-3 text-xs text-[var(--brand-orange-text)] leading-relaxed">
                  {t.profile.notificationsPrefs.iosPushNote}
                </p>
                {user && (
                  <Button
                    type="button"
                    variant={pushSubscribed ? 'outline' : 'default'}
                    size="sm"
                    onClick={handleToggleWebPush}
                  >
                    {pushSubscribed
                      ? t.profile.notificationsPrefs.webPushDisable
                      : t.profile.notificationsPrefs.webPushEnable}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 7. Data Tab */}
        <TabsContent value="data">
          <Card>
            <CardHeader>
              <CardTitle>{t.profile.tabs.data}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 max-w-lg">
              <div className="flex flex-wrap gap-3">
                <Button type="button" variant="outline" onClick={exportJson}>
                  {t.profile.dataPrefs.exportAll}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    clearGuestResults();
                    pushToast({ message: t.common.saved });
                  }}
                >
                  {t.profile.dataPrefs.clearGuest}
                </Button>
                {user && (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleClearAccountHistory}
                  >
                    {t.profile.dataPrefs.clearHistory}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
