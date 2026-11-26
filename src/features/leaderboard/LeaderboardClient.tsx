'use client';

import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { Card, CardContent } from '@/components/ui/card';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type {
  LeaderboardEntry,
  LengthBucket,
  TextLanguage,
} from '@/lib/supabase/types';

export function LeaderboardClient() {
  const { t } = useApp();
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'all'>('week');
  const [language, setLanguage] = useState<TextLanguage>('fa');
  const [lengthBucket, setLengthBucket] = useState<LengthBucket>('medium');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setEntries([]);
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);
    supabase
      .from('leaderboard_view')
      .select('display_name, avatar_color, net_wpm, accuracy, language, length_bucket, period')
      .eq('period', period)
      .eq('language', language)
      .eq('length_bucket', lengthBucket)
      .order('net_wpm', { ascending: false })
      .limit(50)
      .then(({ data }) => {
        if (!mounted) return;
        setEntries((data as LeaderboardEntry[]) ?? []);
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [period, language, lengthBucket]);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
          {t.leaderboard.title}
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-muted)]">
          {t.leaderboard.subtitle}
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <div className="flex flex-wrap gap-1 rounded-[12px] bg-[var(--surface-muted)] p-1 border border-[var(--border)]">
          {(['today', 'week', 'month', 'all'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`rounded-[9px] px-3 py-1.5 text-xs font-medium cursor-pointer ${
                period === p
                  ? 'bg-[var(--brand-orange)] text-white'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {t.leaderboard.periods[p]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="flex gap-1 rounded-[12px] bg-[var(--surface-muted)] p-1 border border-[var(--border)]">
            {(['fa', 'en', 'mixed'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`rounded-[9px] px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  language === lang
                    ? 'bg-[var(--surface)] text-[var(--brand-orange-text)] shadow-[var(--shadow-sm)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {lang === 'fa'
                  ? t.common.persian
                  : lang === 'en'
                    ? t.common.english
                    : t.common.mixed}
              </button>
            ))}
          </div>

          <div className="flex gap-1 rounded-[12px] bg-[var(--surface-muted)] p-1 border border-[var(--border)]">
            {(['short', 'medium', 'long'] as const).map((len) => (
              <button
                key={len}
                type="button"
                onClick={() => setLengthBucket(len)}
                className={`rounded-[9px] px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  lengthBucket === len
                    ? 'bg-[var(--surface)] text-[var(--brand-orange-text)] shadow-[var(--shadow-sm)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {t.common[len]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-[var(--text-muted)]">
              {t.common.loading}
            </div>
          ) : entries.length === 0 ? (
            <div className="p-10 text-center space-y-2 text-sm text-[var(--text-muted)]">
              <Trophy
                className="mx-auto h-8 w-8 text-[var(--brand-orange)]"
                aria-hidden="true"
              />
              <p>{t.leaderboard.empty}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-xs text-[var(--text-muted)]">
                    <th className="px-4 py-3 text-start">{t.leaderboard.rank}</th>
                    <th className="px-4 py-3 text-start">{t.leaderboard.name}</th>
                    <th className="px-4 py-3 text-end">{t.leaderboard.speed}</th>
                    <th className="px-4 py-3 text-end">{t.leaderboard.accuracy}</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry, idx) => (
                    <tr
                      key={`${entry.display_name}-${idx}`}
                      className="border-b border-[var(--border)] last:border-b-0"
                    >
                      <td className="px-4 py-3 font-semibold tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="inline-block h-7 w-7 rounded-full shrink-0"
                            style={{ backgroundColor: entry.avatar_color }}
                            aria-hidden="true"
                          />
                          <span className="font-medium text-[var(--text)]">
                            {entry.display_name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-end font-bold text-[var(--brand-orange-text)] tabular-nums">
                        {entry.net_wpm} WPM
                      </td>
                      <td className="px-4 py-3 text-end tabular-nums">
                        {entry.accuracy}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
