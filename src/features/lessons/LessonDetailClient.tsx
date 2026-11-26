'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CheckCircle2, Lock, XCircle } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  getStoredLessonProgress,
  saveStoredLessonProgress,
} from '@/lib/storage/local';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { TypingMetrics } from '@/lib/scoring/metrics';
import type { LessonProgressRecord } from '@/lib/supabase/types';
import type { Lesson } from '@/features/lessons/schema';
import { KeyboardSvg } from '@/features/lessons/KeyboardSvg';
import { TypingEngine } from '@/features/typing/TypingEngine';

export function LessonDetailClient({ lesson }: { lesson: Lesson }) {
  const { t, user, locale } = useApp();
  const [isUnlocked, setIsUnlocked] = useState(lesson.id === 1);
  const [drillOutcome, setDrillOutcome] = useState<{
    passed: boolean;
    wpm: number;
    accuracy: number;
  } | null>(null);

  useEffect(() => {
    const local = getStoredLessonProgress();
    const checkUnlock = (map: Record<number, LessonProgressRecord>) => {
      if (lesson.id === 1) return true;
      if (map[lesson.id]?.status === 'completed') return true;
      return map[lesson.id - 1]?.status === 'completed';
    };

    setIsUnlocked(checkUnlock(local));

    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    supabase
      .from('lesson_progress')
      .select('*')
      .eq('user_id', user.id)
      .then(({ data }) => {
        if (!data) return;
        const merged = { ...local };
        for (const row of data as LessonProgressRecord[]) {
          merged[row.lesson_id] = row;
        }
        setIsUnlocked(checkUnlock(merged));
      });
  }, [lesson.id, user]);

  const handleDrillComplete = useCallback(
    async (metrics: TypingMetrics) => {
      const passed =
        metrics.accuracy >= lesson.passThreshold.minAccuracy &&
        metrics.netWpm >= lesson.passThreshold.minWpm;

      setDrillOutcome({
        passed,
        wpm: metrics.netWpm,
        accuracy: metrics.accuracy,
      });

      const status: LessonProgressRecord['status'] = passed
        ? 'completed'
        : 'unlocked';
      const nowIso = new Date().toISOString();

      saveStoredLessonProgress({
        lesson_id: lesson.id,
        status,
        best_accuracy: metrics.accuracy,
        best_wpm: metrics.netWpm,
        updated_at: nowIso,
      });

      if (passed && lesson.id < 100) {
        saveStoredLessonProgress({
          lesson_id: lesson.id + 1,
          status: 'unlocked',
          best_accuracy: 0,
          best_wpm: 0,
          updated_at: nowIso,
        });
      }

      const supabase = getSupabaseBrowserClient();
      if (supabase && user) {
        await supabase.from('lesson_progress').upsert({
          user_id: user.id,
          lesson_id: lesson.id,
          status,
          best_accuracy: metrics.accuracy,
          best_wpm: metrics.netWpm,
          updated_at: nowIso,
        });
        if (passed && lesson.id < 100) {
          await supabase.from('lesson_progress').upsert(
            {
              user_id: user.id,
              lesson_id: lesson.id + 1,
              status: 'unlocked',
              best_accuracy: 0,
              best_wpm: 0,
              updated_at: nowIso,
            },
            { onConflict: 'user_id,lesson_id', ignoreDuplicates: true }
          );
        }
      }
    },
    [lesson.id, lesson.passThreshold.minAccuracy, lesson.passThreshold.minWpm, user]
  );

  const stageKey = lesson.stage as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="text-xs text-[var(--brand-orange-text)] font-medium">
            {t.lessons.stages[stageKey]} · {t.lessons.types[lesson.type]}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
            {lesson.id}. {lesson.title}
          </h1>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/lessons/">
            {locale === 'fa' ? (
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{t.lessons.backToList}</span>
          </Link>
        </Button>
      </div>

      {/* Explanation + Target Keys + Pass Threshold */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t.lessons.fingerGuide}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm sm:text-base text-[var(--text)] leading-relaxed">
            {lesson.explanation}
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
            <span>
              {t.lessons.targetKeys}:{' '}
              <strong className="text-[var(--text)]">
                {lesson.targetKeys
                  .map((k) => (k === ' ' ? 'Space' : k === '\u200C' ? 'ZWNJ' : k))
                  .join(' ، ')}
              </strong>
            </span>
            <span>·</span>
            <span className="tabular-nums">
              {t.lessons.passThreshold}: {lesson.passThreshold.minAccuracy}% ·{' '}
              {lesson.passThreshold.minWpm} WPM
            </span>
          </div>

          <KeyboardSvg
            language={lesson.language}
            targetKeys={lesson.targetKeys}
            fingerMap={lesson.fingerMap}
          />
        </CardContent>
      </Card>

      {/* Drill Status or Locked State */}
      {!isUnlocked ? (
        <Card className="p-8 text-center space-y-4">
          <Lock
            className="mx-auto h-10 w-10 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-[var(--text)]">
            {t.lessons.locked}
          </p>
          <Button asChild variant="outline">
            <Link href="/lessons/">{t.lessons.backToList}</Link>
          </Button>
        </Card>
      ) : (
        <>
          {drillOutcome && (
            <div
              role="status"
              className={`rounded-[14px] border p-4 flex flex-wrap items-center justify-between gap-4 ${
                drillOutcome.passed
                  ? 'border-[#16A34A]/50 bg-[#DCFCE7] text-[#14532D] dark:bg-[rgba(22,163,74,0.18)] dark:text-[#BBF7D0]'
                  : 'border-[#DC2626]/50 bg-[#FEE2E2] text-[#7F1D1D] dark:bg-[rgba(220,38,38,0.18)] dark:text-[#FECACA]'
              }`}
            >
              <div className="flex items-center gap-3">
                {drillOutcome.passed ? (
                  <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
                )}
                <div>
                  <div className="font-semibold text-sm">
                    {drillOutcome.passed
                      ? t.lessons.passedTitle
                      : t.lessons.failedTitle}
                  </div>
                  <div className="text-xs opacity-90">
                    {drillOutcome.passed
                      ? t.lessons.passedHint
                      : t.lessons.failedHint}
                  </div>
                </div>
              </div>
              {drillOutcome.passed && lesson.id < 100 && (
                <Button asChild size="sm">
                  <Link href={`/lessons/${lesson.id + 1}/`}>
                    {t.lessons.nextLesson}
                  </Link>
                </Button>
              )}
            </div>
          )}

          <TypingEngine
            hideSelectorBar
            initialText={{
              id: `lesson-${lesson.id}`,
              title: lesson.title,
              body: lesson.drillText,
              language: lesson.language,
              category: 'lesson',
              difficulty: 'beginner',
              length_bucket: 'short',
              source_type: 'static',
              owner_id: null,
            }}
            targetKeys={lesson.targetKeys}
            fingerMap={lesson.fingerMap}
            onComplete={(metrics) => {
              void handleDrillComplete(metrics);
            }}
          />
        </>
      )}
    </div>
  );
}
