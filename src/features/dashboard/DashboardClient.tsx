'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, Star } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatJalaliDate, toJalaliKey } from '@/lib/scoring/persian';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type {
  LessonProgressRecord,
  TestResultRecord,
} from '@/lib/supabase/types';
import { WpmChart } from '@/features/typing/WpmChart';

export function DashboardClient() {
  const { t, locale, user, authLoading } = useApp();
  const [results, setResults] = useState<TestResultRecord[]>([]);
  const [lessonProgress, setLessonProgress] = useState<LessonProgressRecord[]>(
    []
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    let mounted = true;
    Promise.all([
      supabase
        .from('test_results')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('lesson_progress')
        .select('*')
        .eq('user_id', user.id),
    ]).then(([resData, lessonData]) => {
      if (!mounted) return;
      setResults((resData.data as TestResultRecord[]) ?? []);
      setLessonProgress((lessonData.data as LessonProgressRecord[]) ?? []);
      setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, [user]);

  const stats = useMemo(() => {
    const todayKey = toJalaliKey(new Date());
    const todayTests = results.filter(
      (r) => toJalaliKey(new Date(r.created_at)) === todayKey
    ).length;
    const totalTests = results.length;
    const avgWpm =
      totalTests > 0
        ? Math.round(
            results.reduce((acc, r) => acc + r.net_wpm, 0) / totalTests
          )
        : 0;
    const bestWpm =
      totalTests > 0 ? Math.max(...results.map((r) => r.net_wpm)) : 0;
    const totalStars = results.reduce((acc, r) => acc + r.stars, 0);

    return { todayTests, totalTests, avgWpm, bestWpm, totalStars };
  }, [results]);

  const chartSeries = useMemo(() => {
    return [...results]
      .slice(0, 15)
      .reverse()
      .map((r, idx) => ({
        second: idx + 1,
        label: formatJalaliDate(r.created_at, locale),
        netWpm: r.net_wpm,
        grossWpm: r.gross_wpm,
        accuracy: r.accuracy,
      }));
  }, [locale, results]);

  const calendarDays = useMemo(() => {
    const countsByKey = new Map<string, number>();
    for (const r of results) {
      const k = toJalaliKey(new Date(r.created_at));
      countsByKey.set(k, (countsByKey.get(k) ?? 0) + 1);
    }

    const days: Array<{ date: Date; label: string; count: number }> = [];
    for (let i = 89; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = toJalaliKey(d);
      days.push({
        date: d,
        label: formatJalaliDate(d, locale),
        count: countsByKey.get(k) ?? 0,
      });
    }
    return days;
  }, [locale, results]);

  const completedLessonsCount = useMemo(
    () => lessonProgress.filter((l) => l.status === 'completed').length,
    [lessonProgress]
  );

  const badges = useMemo(() => {
    const list: Array<{ title: string; earned: boolean }> = [
      {
        title: locale === 'en' ? 'First Test Completed' : 'نخستین تست کامل',
        earned: stats.totalTests >= 1,
      },
      {
        title: locale === 'en' ? '40+ WPM Milestone' : 'عبور از سرعت ۴۰ WPM',
        earned: stats.bestWpm >= 40,
      },
      {
        title: locale === 'en' ? '10 Tests Streak' : '۱۰ تست ثبت‌شده',
        earned: stats.totalTests >= 10,
      },
      {
        title: locale === 'en' ? 'Stage 1 Graduate' : 'پایان مرحله اول درس‌ها',
        earned: completedLessonsCount >= 15,
      },
    ];
    return list;
  }, [completedLessonsCount, locale, stats.bestWpm, stats.totalTests]);

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[var(--text-muted)]">
        {t.common.loading}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Card className="p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">
            {t.dashboard.title}
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            {t.dashboard.loginPrompt}
          </p>
          <Button asChild>
            <Link href="/login/">{t.nav.login}</Link>
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
          {t.dashboard.title}
        </h1>
        <Button asChild>
          <Link href="/test/">{t.landing.primaryCta}</Link>
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: t.dashboard.today, value: stats.todayTests },
          { label: t.dashboard.totalTests, value: stats.totalTests },
          { label: t.dashboard.averageWpm, value: stats.avgWpm },
          {
            label: t.dashboard.bestWpm,
            value: stats.bestWpm,
            highlight: true,
          },
          { label: t.dashboard.starsEarned, value: stats.totalStars },
        ].map((card) => (
          <Card key={card.label}>
            <CardContent className="p-4">
              <div className="text-xs text-[var(--text-muted)]">
                {card.label}
              </div>
              <div
                className={`mt-1 text-2xl font-bold tabular-nums ${
                  card.highlight
                    ? 'text-[var(--brand-orange-text)]'
                    : 'text-[var(--text)]'
                }`}
              >
                {card.value}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {results.length === 0 ? (
        <Card className="p-8 text-center space-y-4">
          <p className="text-sm text-[var(--text-muted)]">
            {t.dashboard.noTestsYet}
          </p>
          <Button asChild>
            <Link href="/test/">{t.dashboard.startFirstTest}</Link>
          </Button>
        </Card>
      ) : (
        <>
          {/* WPM Trend Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {t.dashboard.wpmChartTitle}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <WpmChart
                data={chartSeries}
                netLabel={t.test.netWpm}
                grossLabel={t.test.grossWpm}
              />
            </CardContent>
          </Card>

          {/* Activity Calendar + Lessons Progress */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">
                  {t.dashboard.activityCalendar}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-15 sm:grid-cols-18 gap-1.5">
                  {calendarDays.map((d, i) => (
                    <div
                      key={i}
                      title={`${d.label}: ${d.count}`}
                      className={`h-4 w-full rounded-[4px] ${
                        d.count === 0
                          ? 'bg-[var(--surface-muted)] border border-[var(--border)]'
                          : d.count === 1
                            ? 'bg-[#FF7A1A]/35'
                            : d.count <= 3
                              ? 'bg-[#FF7A1A]/70'
                              : 'bg-[#FF7A1A]'
                      }`}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {t.dashboard.lessonProgressTitle}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-3xl font-bold tabular-nums text-[var(--brand-orange-text)]">
                  {completedLessonsCount} / 100
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                  <div
                    className="h-full bg-[var(--brand-orange)]"
                    style={{ width: `${completedLessonsCount}%` }}
                  />
                </div>
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link href="/lessons/">{t.nav.lessons}</Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Badges */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t.dashboard.badgesTitle}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {badges.map((b) => (
                <div
                  key={b.title}
                  className={`flex items-center gap-3 rounded-[12px] border p-3 ${
                    b.earned
                      ? 'border-[var(--brand-orange)] bg-[var(--brand-orange-soft)]'
                      : 'border-[var(--border)] bg-[var(--surface-muted)] opacity-55'
                  }`}
                >
                  <Award
                    className={`h-5 w-5 shrink-0 ${
                      b.earned
                        ? 'text-[var(--brand-orange-text)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-medium text-[var(--text)]">
                    {b.title}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Recent Tests Table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t.dashboard.recentTests}</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-xs text-[var(--text-muted)]">
                    <th className="py-2.5 text-start">{t.common.time}</th>
                    <th className="py-2.5 text-start">{t.test.chooseLanguage}</th>
                    <th className="py-2.5 text-end">{t.test.netWpm}</th>
                    <th className="py-2.5 text-end">{t.common.accuracy}</th>
                    <th className="py-2.5 text-end">{t.common.stars}</th>
                  </tr>
                </thead>
                <tbody>
                  {results.slice(0, 15).map((r) => (
                    <tr
                      key={r.id}
                      className="border-b border-[var(--border)] last:border-b-0"
                    >
                      <td className="py-2.5 text-[var(--text-muted)]">
                        {formatJalaliDate(r.created_at, locale)}
                      </td>
                      <td className="py-2.5 uppercase">{r.language}</td>
                      <td className="py-2.5 text-end font-semibold tabular-nums">
                        {r.net_wpm}
                      </td>
                      <td className="py-2.5 text-end tabular-nums">
                        {r.accuracy}%
                      </td>
                      <td className="py-2.5 text-end tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          {r.stars}
                          <Star
                            className="h-3.5 w-3.5 fill-[var(--brand-orange)] text-[var(--brand-orange)]"
                            aria-hidden="true"
                          />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
