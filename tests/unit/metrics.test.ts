import { describe, expect, it } from 'vitest';
import {
  buildWpmSeries,
  calculateAccuracy,
  calculateGrossWpm,
  calculateNetWpm,
  computeTypingMetrics,
  formatDurationMs,
} from '@/lib/scoring/metrics';

describe('typing metrics', () => {
  it('computes net and gross WPM accurately', () => {
    // 250 correct chars in 60s = 50 WPM
    expect(calculateNetWpm(250, 60_000)).toBe(50);
    // 300 typed chars in 60s = 60 gross WPM
    expect(calculateGrossWpm(300, 60_000)).toBe(60);
    expect(calculateNetWpm(0, 60_000)).toBe(0);
    expect(calculateNetWpm(100, 0)).toBe(0);
  });

  it('computes accuracy percentage clamped and rounded', () => {
    expect(calculateAccuracy(95, 100)).toBe(95);
    expect(calculateAccuracy(0, 0)).toBe(100);
    expect(calculateAccuracy(3, 7)).toBe(42.9);
  });

  it('builds 5-second WPM buckets from keystroke timeline', () => {
    const events = [
      { offset_ms: 1000, key: 'a', index: 0, is_correct: true },
      { offset_ms: 2000, key: 'b', index: 1, is_correct: true },
      { offset_ms: 6500, key: 'c', index: 2, is_correct: false },
      { offset_ms: 8000, key: 'Backspace', index: 2, is_correct: true },
      { offset_ms: 9500, key: 'd', index: 2, is_correct: true },
    ];
    const series = buildWpmSeries(events, 10_000);
    expect(series.length).toBe(2);
    expect(series[0].second).toBe(5);
    expect(series[1].second).toBe(10);
  });

  it('formats elapsed milliseconds as mm:ss', () => {
    expect(formatDurationMs(0)).toBe('00:00');
    expect(formatDurationMs(65_000)).toBe('01:05');
  });

  it('aggregates complete metrics bundle', () => {
    const metrics = computeTypingMetrics({
      targetLength: 100,
      correctChars: 90,
      typedChars: 100,
      errors: 10,
      correctedErrors: 4,
      missedChars: 0,
      elapsedMs: 30_000,
    });
    expect(metrics.netWpm).toBe(36);
    expect(metrics.grossWpm).toBe(40);
    expect(metrics.accuracy).toBe(90);
    expect(metrics.correctedErrors).toBe(4);
  });
});
