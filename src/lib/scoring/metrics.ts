export interface KeystrokeEvent {
  offset_ms: number;
  key: string;
  index: number;
  is_correct: boolean;
}

export interface WpmBucketPoint {
  second: number;
  label: string;
  netWpm: number;
  grossWpm: number;
  accuracy: number;
}

export interface TypingMetricsInput {
  targetLength: number;
  correctChars: number;
  typedChars: number;
  errors: number;
  correctedErrors: number;
  missedChars: number;
  elapsedMs: number;
}

export interface TypingMetrics {
  netWpm: number;
  grossWpm: number;
  accuracy: number;
  errors: number;
  correctedErrors: number;
  missedChars: number;
  elapsedMs: number;
}

export function calculateNetWpm(correctChars: number, elapsedMs: number): number {
  if (elapsedMs <= 0 || correctChars <= 0) return 0;
  const minutes = elapsedMs / 60_000;
  return Math.max(0, Math.round((correctChars / 5) / minutes));
}

export function calculateGrossWpm(typedChars: number, elapsedMs: number): number {
  if (elapsedMs <= 0 || typedChars <= 0) return 0;
  const minutes = elapsedMs / 60_000;
  return Math.max(0, Math.round((typedChars / 5) / minutes));
}

export function calculateAccuracy(correctChars: number, typedChars: number): number {
  if (typedChars <= 0) return 100;
  const pct = (Math.max(0, correctChars) / typedChars) * 100;
  return Math.min(100, Math.max(0, Math.round(pct * 10) / 10));
}

export function computeTypingMetrics(input: TypingMetricsInput): TypingMetrics {
  const safeElapsed = Math.max(100, input.elapsedMs);
  return {
    netWpm: calculateNetWpm(input.correctChars, safeElapsed),
    grossWpm: calculateGrossWpm(input.typedChars, safeElapsed),
    accuracy: calculateAccuracy(input.correctChars, input.typedChars),
    errors: Math.max(0, input.errors),
    correctedErrors: Math.max(0, input.correctedErrors),
    missedChars: Math.max(0, input.missedChars),
    elapsedMs: Math.max(0, Math.round(input.elapsedMs)),
  };
}

/**
 * Generates 5-second bucket WPM series from keystroke events.
 */
export function buildWpmSeries(events: KeystrokeEvent[], totalElapsedMs: number): WpmBucketPoint[] {
  const bucketMs = 5000;
  const maxMs = Math.max(bucketMs, totalElapsedMs);
  const bucketCount = Math.max(1, Math.ceil(maxMs / bucketMs));
  const series: WpmBucketPoint[] = [];

  for (let i = 0; i < bucketCount; i++) {
    const endMs = Math.min((i + 1) * bucketMs, maxMs);
    const eventsUpToBucket = events.filter(
      (ev) => ev.offset_ms <= endMs && ev.key !== 'Backspace'
    );
    const correctCount = eventsUpToBucket.filter((ev) => ev.is_correct).length;
    const totalCount = eventsUpToBucket.length;
    const minutes = endMs / 60_000;

    const netWpm = minutes > 0 ? Math.round((correctCount / 5) / minutes) : 0;
    const grossWpm = minutes > 0 ? Math.round((totalCount / 5) / minutes) : 0;
    const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 100;
    const second = Math.round(endMs / 1000);

    series.push({
      second,
      label: formatDurationSeconds(second),
      netWpm,
      grossWpm,
      accuracy,
    });
  }

  return series;
}

export function formatDurationMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  return formatDurationSeconds(totalSeconds);
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
