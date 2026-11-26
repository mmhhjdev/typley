'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Lock, PlayCircle } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { getStoredLessonProgress } from '@/lib/storage/local';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { LessonProgressRecord } from '@/lib/supabase/types';
import type { Lesson } from '@/features/lessons/schema';

export function LessonsListClient({ lessons }: { lessons: Lesson[] }) {
  const { t, user } = useApp();
  const [progressMap, setProgressMap] = useState<
    Record<number, LessonProgressRecord>
  >({});
  const [activeStage, setActiveStage] = useState<number | 'all'>('all');

  useEffect(() => {
    const local = getStoredLessonProgress();
    setProgressMap(local);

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
        setProgressMap(merged);
      });
  }, [user]);

  const highestCompletedId = useMemo(() => {
    let maxId = 0;
    for (const [idStr, rec] of Object.entries(progressMap)) {
      if (rec.status === 'completed') {
        maxId = Math.max(maxId, Number(idStr));
      }
    }
    return maxId;
  }, [progressMap]);

  const stages = [1, 2, 3, 4, 5, 6, 7, 8] as const;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
          {t.lessons.title}
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-muted)]">
          {t.lessons.subtitle}
        </p>
      </div>

      {/* Stage Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveStage('all')}
          className={`rounded-[12px] px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
            activeStage === 'all'
              ? 'border-[var(--brand-orange)] bg-[var(--brand-orange)] text-white'
              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
          }`}
        >
          {t.common.all}
        </button>
        {stages.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setActiveStage(st)}
            className={`rounded-[12px] px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              activeStage === st
                ? 'border-[var(--brand-orange)] bg-[var(--brand-orange)] text-white'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            {t.lessons.stages[st]}
          </button>
        ))}
      </div>

      {/* Stages List */}
      <div className="space-y-10">
        {stages
          .filter((st) => activeStage === 'all' || activeStage === st)
          .map((stageNum) => {
            const stageLessons = lessons.filter((l) => l.stage === stageNum);
            return (
              <section key={stageNum} className="space-y-4">
                <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text)] border-b border-[var(--border)] pb-2">
                  {t.lessons.stages[stageNum]}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {stageLessons.map((lesson) => {
                    const rec = progressMap[lesson.id];
                    const isCompleted = rec?.status === 'completed';
                    // Sequential unlock: Lesson 1 is always unlocked; Lesson N unlocks when N-1 is completed
                    const isUnlocked =
                      lesson.id === 1 ||
                      isCompleted ||
                      lesson.id <= highestCompletedId + 1;

                    const typeLabel = t.lessons.types[lesson.type];

                    return (
                      <Link
                        key={lesson.id}
                        href={`/lessons/${lesson.id}/`}
                        aria-disabled={!isUnlocked}
                        onClick={(e) => {
                          if (!isUnlocked) e.preventDefault();
                        }}
                        className={`block rounded-[14px] border p-4 transition-colors ${
                          !isUnlocked
                            ? 'border-[var(--border)] bg-[var(--surface-muted)] opacity-65 cursor-not-allowed'
                            : isCompleted
                              ? 'border-[#16A34A]/40 bg-[var(--surface)] hover:border-[#16A34A]'
                              : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand-orange)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)] mb-2">
                          <span className="font-medium text-[var(--brand-orange-text)]">
                            {lesson.id}. {typeLabel}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            {isCompleted ? (
                              <CheckCircle2
                                className="h-4 w-4 text-[#16A34A]"
                                aria-label={t.lessons.completed}
                              />
                            ) : isUnlocked ? (
                              <PlayCircle
                                className="h-4 w-4 text-[var(--brand-orange)]"
                                aria-label={t.lessons.unlocked}
                              />
                            ) : (
                              <Lock
                                className="h-4 w-4 text-[var(--text-muted)]"
                                aria-label={t.lessons.locked}
                              />
                            )}
                          </span>
                        </div>
                        <h3 className="font-semibold text-sm text-[var(--text)] leading-snug">
                          {lesson.title}
                        </h3>
                        <div className="mt-2 flex items-center gap-3 text-xs text-[var(--text-muted)] tabular-nums">
                          <span>
                            {t.lessons.passThreshold}: {lesson.passThreshold.minAccuracy}% ·{' '}
                            {lesson.passThreshold.minWpm} WPM
                          </span>
                          {rec && rec.best_wpm > 0 && (
                            <span className="text-[var(--brand-orange-text)] font-medium">
                              {rec.best_wpm} WPM
                            </span>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
      </div>
    </div>
  );
}
