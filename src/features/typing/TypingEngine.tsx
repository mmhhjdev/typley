'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Download,
  Keyboard,
  ListChecks,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Star,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Select } from '@/components/ui/select';
import {
  buildWpmSeries,
  computeTypingMetrics,
  formatDurationMs,
  type KeystrokeEvent,
  type TypingMetrics,
} from '@/lib/scoring/metrics';
import { calculateStars, type StarResult } from '@/lib/scoring/stars';
import { compareTypedChar, ZWNJ } from '@/lib/scoring/persian';
import { saveGuestResult } from '@/lib/storage/local';
import {
  getSupabaseBrowserClient,
  getSupabaseEdgeFunctionUrl,
} from '@/lib/supabase/client';
import type {
  LengthBucket,
  PracticeText,
  TestResultRecord,
  TextLanguage,
} from '@/lib/supabase/types';
import { STATIC_PRACTICE_TEXTS } from '@/content/texts';
import type { FingerId } from '@/features/lessons/schema';
import { KeyboardSvg } from '@/features/lessons/KeyboardSvg';
import { tokenizeTextWithIndices, renderBdiToken } from './bidi';
import { playKeyClickSound, unlockAudioOnGesture } from './sound';
import { WpmChart } from './WpmChart';
import { generateResultPngDataUrl } from './shareCard';

const IDLE_PAUSE_MS = 60_000;

export interface TypingEngineProps {
  initialText?: PracticeText;
  availableTexts?: PracticeText[];
  hideSelectorBar?: boolean;
  targetKeys?: string[];
  fingerMap?: Record<string, FingerId>;
  onComplete?: (metrics: TypingMetrics, stars: StarResult) => void;
  onNextText?: () => void;
}

type TestStatus = 'idle' | 'running' | 'paused' | 'completed';

export function TypingEngine({
  initialText,
  availableTexts,
  hideSelectorBar = false,
  targetKeys,
  fingerMap,
  onComplete,
  onNextText,
}: TypingEngineProps) {
  const {
    t,
    locale,
    appearance,
    updateAppearance,
    typingSettings,
    updateTypingSettings,
    user,
    pushToast,
  } = useApp();

  const textsPool = availableTexts ?? STATIC_PRACTICE_TEXTS;

  const [selectedLang, setSelectedLang] = useState<TextLanguage>(
    initialText?.language ?? typingSettings.defaultLanguage
  );
  const [selectedLength, setSelectedLength] = useState<LengthBucket>(
    initialText?.length_bucket ?? typingSettings.defaultLength
  );
  const [selectedSource, setSelectedSource] = useState<'library' | 'ai' | 'lesson'>(
    hideSelectorBar ? 'lesson' : 'library'
  );
  const [activeText, setActiveText] = useState<PracticeText>(
    initialText ?? textsPool[0]
  );

  useEffect(() => {
    if (initialText) {
      setActiveText(initialText);
      setSelectedLang(initialText.language);
      setSelectedLength(initialText.length_bucket);
    }
  }, [initialText]);

  const [typedValue, setTypedValue] = useState<string>('');
  const [status, setStatus] = useState<TestStatus>('idle');
  const [pauseReason, setPauseReason] = useState<'manual' | 'focus' | null>(null);
  const [displayElapsedMs, setDisplayElapsedMs] = useState<number>(0);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [finalResult, setFinalResult] = useState<{
    metrics: TypingMetrics;
    stars: StarResult;
    series: ReturnType<typeof buildWpmSeries>;
    savedToAccount: boolean;
  } | null>(null);

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const isComposingRef = useRef<boolean>(false);

  // High-precision timing refs (never use setInterval for elapsed math)
  const startPerfRef = useRef<number | null>(null);
  const pausedAtPerfRef = useRef<number | null>(null);
  const totalPausedMsRef = useRef<number>(0);
  const lastActivityPerfRef = useRef<number | null>(null);

  // Keystroke analytics refs
  const eventsRef = useRef<KeystrokeEvent[]>([]);
  const errorIndicesEverRef = useRef<Set<number>>(new Set());
  const correctedIndicesRef = useRef<Set<number>>(new Set());
  const totalErrorsCountRef = useRef<number>(0);
  const prevTypedRef = useRef<string>('');

  const targetText = activeText.body;

  const focusInput = useCallback(() => {
    if (status === 'completed') return;
    inputRef.current?.focus({ preventScroll: true });
  }, [status]);

  const getCurrentElapsedMs = useCallback((): number => {
    if (startPerfRef.current === null) return 0;
    const now = performance.now();
    const activePause =
      pausedAtPerfRef.current !== null ? now - pausedAtPerfRef.current : 0;
    return Math.max(
      0,
      now - startPerfRef.current - totalPausedMsRef.current - activePause
    );
  }, []);

  const resetTest = useCallback(
    (nextText?: PracticeText) => {
      if (nextText) {
        setActiveText(nextText);
      }
      setTypedValue('');
      prevTypedRef.current = '';
      setStatus('idle');
      setPauseReason(null);
      setDisplayElapsedMs(0);
      setFinalResult(null);

      startPerfRef.current = null;
      pausedAtPerfRef.current = null;
      totalPausedMsRef.current = 0;
      lastActivityPerfRef.current = null;
      eventsRef.current = [];
      errorIndicesEverRef.current = new Set();
      correctedIndicesRef.current = new Set();
      totalErrorsCountRef.current = 0;

      requestAnimationFrame(() => {
        inputRef.current?.focus({ preventScroll: true });
      });
    },
    []
  );

  const pauseTest = useCallback((reason: 'manual' | 'focus') => {
    setStatus((prev) => {
      if (prev !== 'running') return prev;
      pausedAtPerfRef.current = performance.now();
      setPauseReason(reason);
      return 'paused';
    });
  }, []);

  const resumeTest = useCallback(() => {
    setStatus((prev) => {
      if (prev !== 'paused') return prev;
      if (pausedAtPerfRef.current !== null) {
        totalPausedMsRef.current += performance.now() - pausedAtPerfRef.current;
        pausedAtPerfRef.current = null;
      }
      lastActivityPerfRef.current = performance.now();
      setPauseReason(null);
      return 'running';
    });
    requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
  }, []);

  // Refresh live clock smoothly via requestAnimationFrame & detect >60s idle
  useEffect(() => {
    if (status !== 'running') return;
    let rafId = 0;

    const tick = () => {
      const now = performance.now();
      if (
        lastActivityPerfRef.current !== null &&
        now - lastActivityPerfRef.current > IDLE_PAUSE_MS
      ) {
        // Exclude the idle period beyond the pause moment
        pausedAtPerfRef.current = lastActivityPerfRef.current + IDLE_PAUSE_MS;
        setPauseReason('focus');
        setStatus('paused');
        setDisplayElapsedMs(getCurrentElapsedMs());
        return;
      }
      setDisplayElapsedMs(getCurrentElapsedMs());
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [status, getCurrentElapsedMs]);

  // Auto-pause on tab blur / visibility hidden
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && status === 'running') {
        pauseTest('focus');
      }
    };
    const onWindowBlur = () => {
      if (status === 'running') {
        pauseTest('focus');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [status, pauseTest]);

  const finishTest = useCallback(
    async (finalTyped: string) => {
      const elapsedMs = Math.max(500, getCurrentElapsedMs());
      setDisplayElapsedMs(elapsedMs);
      setStatus('completed');

      let correctChars = 0;
      for (let i = 0; i < targetText.length; i++) {
        const typedCh = finalTyped[i];
        if (
          typedCh !== undefined &&
          compareTypedChar(
            targetText[i],
            typedCh,
            typingSettings.persianNormalization
          )
        ) {
          correctChars += 1;
        }
      }

      const typedChars = finalTyped.length;
      const missedChars = Math.max(0, targetText.length - typedChars);
      const metrics = computeTypingMetrics({
        targetLength: targetText.length,
        correctChars,
        typedChars,
        errors: totalErrorsCountRef.current,
        correctedErrors: correctedIndicesRef.current.size,
        missedChars,
        elapsedMs,
      });

      const stars = calculateStars({
        accuracy: metrics.accuracy,
        netWpm: metrics.netWpm,
      });
      const series = buildWpmSeries(eventsRef.current, elapsedMs);
      const clientId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;

      let savedToAccount = false;
      const supabase = getSupabaseBrowserClient();
      const submitFnUrl = getSupabaseEdgeFunctionUrl('submit-result');

      if (supabase && user && submitFnUrl) {
        try {
          const { data: sessionData } = await supabase.auth.getSession();
          const token = sessionData.session?.access_token;
          if (token) {
            const res = await fetch(submitFnUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                client_id: clientId,
                text_id: activeText.source_type === 'static' ? activeText.id : null,
                target_text: targetText,
                language: activeText.language,
                length_bucket: activeText.length_bucket,
                elapsed_ms: metrics.elapsedMs,
                events: eventsRef.current,
              }),
            });
            if (res.ok) {
              savedToAccount = true;
            }
          }
        } catch {
          // Fallback to guest persistence below if offline
        }
      }

      if (!savedToAccount) {
        const localRecord: TestResultRecord = {
          id: clientId,
          client_id: clientId,
          text_id: activeText.id,
          language: activeText.language,
          length_bucket: activeText.length_bucket,
          net_wpm: metrics.netWpm,
          gross_wpm: metrics.grossWpm,
          accuracy: metrics.accuracy,
          errors: metrics.errors,
          corrected_errors: metrics.correctedErrors,
          missed_chars: metrics.missedChars,
          elapsed_ms: metrics.elapsedMs,
          stars: stars.stars,
          wpm_series: series,
          created_at: new Date().toISOString(),
        };
        saveGuestResult(localRecord);
      }

      setFinalResult({ metrics, stars, series, savedToAccount });
      onComplete?.(metrics, stars);
    },
    [
      activeText.id,
      activeText.language,
      activeText.length_bucket,
      activeText.source_type,
      getCurrentElapsedMs,
      onComplete,
      targetText,
      typingSettings.persianNormalization,
      user,
    ]
  );

  const processInputUpdate = useCallback(
    (rawNext: string) => {
      if (status === 'completed') return;

      // Enforce allowErrorCorrection setting
      let next = rawNext;
      const prev = prevTypedRef.current;
      if (!typingSettings.allowErrorCorrection && next.length < prev.length) {
        next = prev;
        if (inputRef.current) inputRef.current.value = prev;
        return;
      }

      next = next.slice(0, targetText.length);

      unlockAudioOnGesture();

      if (status === 'idle' && next.length > 0) {
        const now = performance.now();
        startPerfRef.current = now;
        lastActivityPerfRef.current = now;
        setStatus('running');
      } else if (status === 'paused') {
        resumeTest();
      } else {
        lastActivityPerfRef.current = performance.now();
      }

      const offsetMs = Math.max(0, Math.round(getCurrentElapsedMs()));

      if (next.length < prev.length) {
        eventsRef.current.push({
          offset_ms: offsetMs,
          key: 'Backspace',
          index: next.length,
          is_correct: true,
        });
        if (typingSettings.clickSound) playKeyClickSound(true);
      } else if (next.length > prev.length) {
        for (let idx = prev.length; idx < next.length; idx++) {
          const ch = next[idx];
          const expected = targetText[idx] ?? '';
          const ok = compareTypedChar(
            expected,
            ch,
            typingSettings.persianNormalization
          );
          eventsRef.current.push({
            offset_ms: offsetMs,
            key: ch,
            index: idx,
            is_correct: ok,
          });
          if (!ok) {
            totalErrorsCountRef.current += 1;
            errorIndicesEverRef.current.add(idx);
          } else if (errorIndicesEverRef.current.has(idx)) {
            correctedIndicesRef.current.add(idx);
          }
          if (typingSettings.clickSound) playKeyClickSound(ok);
        }
      }

      prevTypedRef.current = next;
      setTypedValue(next);

      if (next.length >= targetText.length) {
        void finishTest(next);
      }
    },
    [
      finishTest,
      getCurrentElapsedMs,
      resumeTest,
      status,
      targetText,
      typingSettings.allowErrorCorrection,
      typingSettings.clickSound,
      typingSettings.persianNormalization,
    ]
  );

  const handleBeforeInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const native = e.nativeEvent as InputEvent;
    if (
      !typingSettings.allowErrorCorrection &&
      native.inputType?.startsWith('delete')
    ) {
      e.preventDefault();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    if (isComposingRef.current) {
      // Allow IME composition visually without premature error counts until compositionend
      setTypedValue(val.slice(0, targetText.length));
      return;
    }
    processInputUpdate(val);
  };

  const handleCompositionStart = () => {
    isComposingRef.current = true;
  };

  const handleCompositionEnd = (
    e: React.CompositionEvent<HTMLTextAreaElement>
  ) => {
    isComposingRef.current = false;
    processInputUpdate(e.currentTarget.value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      resetTest();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      if (status === 'running') pauseTest('manual');
      else if (status === 'paused') resumeTest();
    }
  };

  // Live metrics calculation
  const liveMetrics = useMemo(() => {
    let correct = 0;
    for (let i = 0; i < typedValue.length; i++) {
      if (
        compareTypedChar(
          targetText[i] ?? '',
          typedValue[i],
          typingSettings.persianNormalization
        )
      ) {
        correct += 1;
      }
    }
    return computeTypingMetrics({
      targetLength: targetText.length,
      correctChars: correct,
      typedChars: typedValue.length,
      errors: totalErrorsCountRef.current,
      correctedErrors: correctedIndicesRef.current.size,
      missedChars: Math.max(0, targetText.length - typedValue.length),
      elapsedMs: Math.max(500, displayElapsedMs),
    });
  }, [
    displayElapsedMs,
    targetText,
    typedValue,
    typingSettings.persianNormalization,
  ]);

  const progressPct =
    targetText.length > 0
      ? Math.min(100, Math.round((typedValue.length / targetText.length) * 100))
      : 0;

  const tokens = useMemo(() => tokenizeTextWithIndices(targetText), [targetText]);
  const cursorIndex = typedValue.length;
  const nextExpectedChar = targetText[cursorIndex] ?? '';

  // Find active word span for subtle highlight
  const activeWordBounds = useMemo(() => {
    const token = tokens.find(
      (tk) =>
        tk.isWord &&
        cursorIndex >= tk.startIndex &&
        cursorIndex < tk.startIndex + tk.text.length
    );
    return token
      ? { start: token.startIndex, end: token.startIndex + token.text.length }
      : null;
  }, [tokens, cursorIndex]);

  const filteredTexts = useMemo(() => {
    return textsPool.filter(
      (item) =>
        (selectedLang === item.language || textsPool.length <= 1) &&
        (selectedLength === item.length_bucket ||
          !textsPool.some(
            (x) =>
              x.language === selectedLang && x.length_bucket === selectedLength
          ))
    );
  }, [textsPool, selectedLang, selectedLength]);

  const handleLanguageSwitch = (lang: TextLanguage) => {
    setSelectedLang(lang);
    const match =
      textsPool.find(
        (x) => x.language === lang && x.length_bucket === selectedLength
      ) ?? textsPool.find((x) => x.language === lang);
    if (match) resetTest(match);
  };

  const handleLengthSwitch = (len: LengthBucket) => {
    setSelectedLength(len);
    const match =
      textsPool.find(
        (x) => x.language === selectedLang && x.length_bucket === len
      ) ?? textsPool.find((x) => x.length_bucket === len);
    if (match) resetTest(match);
  };

  const handleNextText = () => {
    if (onNextText) {
      onNextText();
      return;
    }
    const pool = filteredTexts.length > 0 ? filteredTexts : textsPool;
    const currentIdx = pool.findIndex((item) => item.id === activeText.id);
    const nextItem = pool[(currentIdx + 1) % pool.length] ?? pool[0];
    if (nextItem) resetTest(nextItem);
  };

  const handleDownloadShareCard = async () => {
    if (!finalResult) return;
    try {
      const dataUrl = await generateResultPngDataUrl({
        stars: finalResult.stars.stars,
        netWpm: finalResult.metrics.netWpm,
        accuracy: finalResult.metrics.accuracy,
        elapsedFormatted: formatDurationMs(finalResult.metrics.elapsedMs),
        locale,
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `typlay-result-${finalResult.metrics.netWpm}wpm.png`;
      link.click();
    } catch {
      pushToast({ message: t.common.error, variant: 'error' });
    }
  };

  const textDir = activeText.language === 'en' ? 'ltr' : 'rtl';
  const textFontClass =
    activeText.language === 'en' ? 'font-typing-en' : 'font-typing-fa';

  if (status === 'completed' && finalResult) {
    const starMsg = t.test.starMessages[finalResult.stars.messageKey];
    return (
      <div className="space-y-6">
        <Card className="rounded-[20px]">
          <CardHeader className="text-center pb-3">
            <CardTitle className="text-2xl">{t.test.resultsTitle}</CardTitle>
            <div
              className="mt-3 flex items-center justify-center gap-2"
              aria-label={`${finalResult.stars.stars} / 5 ${t.common.stars}`}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`h-8 w-8 ${
                    n <= finalResult.stars.stars
                      ? 'fill-[var(--brand-orange)] text-[var(--brand-orange)]'
                      : 'text-[var(--border)]'
                  }`}
                  aria-hidden="true"
                />
              ))}
            </div>
            <p className="mt-3 text-sm font-medium text-[var(--brand-orange-text)]">
              {starMsg}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {finalResult.savedToAccount
                ? t.test.savedToAccount
                : t.test.savedLocally}
            </p>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Key metrics grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {[
                {
                  label: t.test.netWpm,
                  value: finalResult.metrics.netWpm,
                  accent: true,
                },
                {
                  label: t.test.grossWpm,
                  value: finalResult.metrics.grossWpm,
                },
                {
                  label: t.common.accuracy,
                  value: `${finalResult.metrics.accuracy}%`,
                },
                {
                  label: t.test.totalTime,
                  value: formatDurationMs(finalResult.metrics.elapsedMs),
                },
                {
                  label: t.test.errorsCount,
                  value: finalResult.metrics.errors,
                },
                {
                  label: t.test.correctedErrors,
                  value: finalResult.metrics.correctedErrors,
                },
                {
                  label: t.test.missedChars,
                  value: finalResult.metrics.missedChars,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-center"
                >
                  <div className="text-xs text-[var(--text-muted)]">
                    {stat.label}
                  </div>
                  <div
                    className={`mt-1 text-xl font-bold tabular-nums ${
                      stat.accent
                        ? 'text-[var(--brand-orange-text)]'
                        : 'text-[var(--text)]'
                    }`}
                  >
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            {/* WPM over time chart (5s buckets) */}
            <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4">
              <h4 className="mb-3 text-sm font-semibold text-[var(--text)]">
                {t.test.wpmOverTime}
              </h4>
              <WpmChart
                data={finalResult.series}
                netLabel={t.test.netWpm}
                grossLabel={t.test.grossWpm}
              />
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button type="button" onClick={() => resetTest()}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t.test.tryAgain}</span>
              </Button>
              <Button type="button" variant="secondary" onClick={handleNextText}>
                <span>{t.test.nextText}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleDownloadShareCard}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{t.test.shareResult}</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Selector Bar (Language, Source, Length) */}
      {!hideSelectorBar && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-[var(--shadow-sm)]">
          <div className="flex flex-wrap items-center gap-2">
            {/* Language segmented control */}
            <div
              role="group"
              aria-label={t.test.chooseLanguage}
              className="inline-flex items-center gap-1 rounded-[12px] bg-[var(--surface-muted)] p-1 border border-[var(--border)]"
            >
              {(['fa', 'en', 'mixed'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => handleLanguageSwitch(lang)}
                  className={`rounded-[9px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedLang === lang
                      ? 'bg-[var(--brand-orange)] text-white'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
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

            {/* Length bucket segmented control */}
            <div
              role="group"
              aria-label={t.test.chooseLength}
              className="inline-flex items-center gap-1 rounded-[12px] bg-[var(--surface-muted)] p-1 border border-[var(--border)]"
            >
              {(['short', 'medium', 'long'] as const).map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => handleLengthSwitch(len)}
                  className={`rounded-[9px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedLength === len
                      ? 'bg-[var(--surface)] text-[var(--brand-orange-text)] shadow-[var(--shadow-sm)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {t.common[len]}
                </button>
              ))}
            </div>

            {/* Text source */}
            <div className="w-40">
              <Select
                aria-label={t.test.chooseSource}
                value={selectedSource}
                onChange={(e) => {
                  const nextSrc = e.target.value as 'library' | 'ai' | 'lesson';
                  setSelectedSource(nextSrc);
                  setPickerOpen(true);
                }}
              >
                <option value="library">{t.test.sourceLibrary}</option>
                <option value="ai">{t.test.sourceAi}</option>
                <option value="lesson">{t.test.sourceLesson}</option>
              </Select>
            </div>
          </div>

          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => resetTest()}
              aria-label={t.test.restart}
              title={t.test.restart}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant={status === 'paused' ? 'default' : 'outline'}
              size="icon"
              onClick={() =>
                status === 'paused' ? resumeTest() : pauseTest('manual')
              }
              disabled={status === 'idle'}
              aria-label={status === 'paused' ? t.test.resume : t.test.pause}
              title={status === 'paused' ? t.test.resume : t.test.pause}
            >
              {status === 'paused' ? (
                <Play className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Pause className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
            <Button
              type="button"
              variant={typingSettings.virtualKeyboard ? 'secondary' : 'outline'}
              size="icon"
              onClick={() =>
                updateTypingSettings({
                  virtualKeyboard: !typingSettings.virtualKeyboard,
                })
              }
              aria-label={t.test.keyboardToggle}
              title={t.test.keyboardToggle}
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant={typingSettings.clickSound ? 'secondary' : 'outline'}
              size="icon"
              onClick={() => {
                unlockAudioOnGesture();
                updateTypingSettings({
                  clickSound: !typingSettings.clickSound,
                });
              }}
              aria-label={t.test.soundToggle}
              title={t.test.soundToggle}
            >
              {typingSettings.clickSound ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() =>
                updateAppearance({
                  theme: appearance.theme === 'light' ? 'dark' : 'light',
                })
              }
              aria-label={t.test.themeToggle}
              title={t.test.themeToggle}
            >
              {appearance.theme === 'light' ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setSettingsOpen(true)}
              aria-label={t.test.settings}
              title={t.test.settings}
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPickerOpen(true)}
            >
              <ListChecks className="h-4 w-4" aria-hidden="true" />
              <span>{t.test.chooseTextBtn}</span>
            </Button>
          </div>
        </div>
      )}

      {/* Live Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 flex items-center justify-between">
          <span className="text-xs text-[var(--text-muted)]">{t.common.time}</span>
          <span className="text-lg font-bold tabular-nums text-[var(--text)]">
            {formatDurationMs(displayElapsedMs)}
          </span>
        </div>
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 flex items-center justify-between">
          <span className="text-xs text-[var(--text-muted)]">{t.test.netWpm}</span>
          <span className="text-lg font-bold tabular-nums text-[var(--brand-orange-text)]">
            {status === 'idle' ? 0 : liveMetrics.netWpm}
          </span>
        </div>
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 flex items-center justify-between">
          <span className="text-xs text-[var(--text-muted)]">
            {t.test.liveAccuracy}
          </span>
          <span className="text-lg font-bold tabular-nums text-[var(--text)]">
            {typedValue.length === 0 ? 100 : liveMetrics.accuracy}%
          </span>
        </div>
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 flex items-center justify-between">
          <span className="text-xs text-[var(--text-muted)]">
            {t.test.errorsCount}
          </span>
          <span className="text-lg font-bold tabular-nums text-[var(--text)]">
            {totalErrorsCountRef.current}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-[var(--border)]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progressPct}
        aria-label={t.test.progress}
      >
        <div
          className="h-full bg-[var(--brand-orange)] transition-transform duration-150 origin-left rtl:origin-right"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Main Typing Canvas */}
      <div
        onClick={focusInput}
        className="relative rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-[var(--shadow-soft)] cursor-text"
      >
        <div className="mb-3 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>{activeText.title}</span>
          <span>{t.test.hintShortcuts}</span>
        </div>

        {/* Hidden Accessible Textarea capturing IME & Composition events */}
        <textarea
          ref={inputRef}
          value={typedValue}
          onBeforeInput={handleBeforeInput}
          onChange={handleChange}
          onCompositionStart={handleCompositionStart}
          onCompositionEnd={handleCompositionEnd}
          onKeyDown={handleKeyDown}
          aria-label={t.test.title}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          dir={textDir}
          className="sr-only"
        />

        {/* Displayed Full Text with Per-Character Grading & Caret */}
        <div
          dir={textDir}
          className={`select-none whitespace-pre-wrap text-xl sm:text-2xl ${textFontClass}`}
        >
          {tokens.map((token) => {
            const isCurrentWord =
              activeWordBounds &&
              token.startIndex === activeWordBounds.start;

            const chars = Array.from(token.text).map((expectedChar, offset) => {
              const charIndex = token.startIndex + offset;
              const typedChar = typedValue[charIndex];
              const isTyped = charIndex < typedValue.length;
              const isCurrent = charIndex === cursorIndex;

              let charClass = 'text-[var(--typing-untyped)]';
              if (isTyped) {
                const ok = compareTypedChar(
                  expectedChar,
                  typedChar,
                  typingSettings.persianNormalization
                );
                charClass = ok
                  ? 'text-[var(--typing-correct-text)] bg-[var(--typing-correct-bg)] rounded-[3px]'
                  : 'text-[var(--typing-wrong-text)] bg-[var(--typing-wrong-bg)] underline decoration-[#DC2626] decoration-2 underline-offset-4 rounded-[3px]';
              }

              const displayGlyph =
                expectedChar === ZWNJ ? '\u200C' : expectedChar;

              return (
                <span
                  key={charIndex}
                  className={`relative inline ${charClass}`}
                >
                  {isCurrent && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1 bottom-1 start-0 w-[2.5px] bg-[var(--brand-orange)] animate-pulse"
                    />
                  )}
                  {displayGlyph}
                </span>
              );
            });

            return renderBdiToken(
              token,
              chars,
              isCurrentWord
                ? 'rounded-[6px] bg-[var(--typing-word-active)] px-0.5'
                : undefined
            );
          })}
        </div>

        {/* Paused Overlay */}
        {status === 'paused' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-[20px] bg-[var(--surface)]/95 p-6 text-center">
            <p className="text-sm font-medium text-[var(--text)]">
              {pauseReason === 'focus'
                ? t.test.pausedReasonFocus
                : t.test.pausedManual}
            </p>
            <Button type="button" onClick={resumeTest}>
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{t.test.resume}</span>
            </Button>
          </div>
        )}
      </div>

      {/* Virtual Keyboard */}
      {typingSettings.virtualKeyboard && (
        <KeyboardSvg
          language={activeText.language}
          activeChar={nextExpectedChar}
          targetKeys={targetKeys}
          fingerMap={fingerMap}
        />
      )}

      {/* Quick Typing Settings Dialog */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.test.settings}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm">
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
                onCheckedChange={(v) => {
                  if (v) unlockAudioOnGesture();
                  updateTypingSettings({ clickSound: v });
                }}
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
          </div>
        </DialogContent>
      </Dialog>

      {/* Text Picker Dialog */}
      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-w-xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t.test.selectText}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {textsPool.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  resetTest(item);
                  setPickerOpen(false);
                }}
                className={`w-full rounded-[12px] border p-3.5 text-start transition-colors cursor-pointer ${
                  item.id === activeText.id
                    ? 'border-[var(--brand-orange)] bg-[var(--brand-orange-soft)]'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-sm text-[var(--text)]">
                    {item.title}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {item.language.toUpperCase()} · {t.common[item.length_bucket]}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">
                  {item.body}
                </p>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
