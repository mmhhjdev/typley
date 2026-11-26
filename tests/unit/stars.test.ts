import { describe, expect, it } from 'vitest';
import { calculateStars } from '@/lib/scoring/stars';

describe('calculateStars exact formula and boundaries', () => {
  it('awards 5 stars when C >= 90 and accuracy >= 85', () => {
    // A = 100, netWpm = 60 -> S = 100 -> C = 100
    expect(calculateStars({ accuracy: 100, netWpm: 60 }).stars).toBe(5);
    // Exact boundary C = 90: A = 90, netWpm = 54 (S = 90) -> C = 90
    expect(calculateStars({ accuracy: 90, netWpm: 54 }).stars).toBe(5);
    // A = 85 -> 0.65 * 85 + 0.35 * 100 = 55.25 + 35 = 90.25 -> 5 stars (no cap because A >= 85)
    expect(calculateStars({ accuracy: 85, netWpm: 60 }).stars).toBe(5);
  });

  it('caps at 3 stars when accuracy < 85 even if C >= 78 or C >= 90', () => {
    // A = 84.9, S = 100 -> C = 55.185 + 35 = 90.185 (raw 5, capped to 3)
    const res = calculateStars({ accuracy: 84.9, netWpm: 60 });
    expect(res.stars).toBe(3);
    expect(res.cappedByAccuracy).toBe(true);
  });

  it('caps at 2 stars when accuracy < 70 even if C >= 65', () => {
    // A = 69.9, S = 100 -> C = 45.435 + 35 = 80.435 (raw 4, capped to 2)
    const res = calculateStars({ accuracy: 69.9, netWpm: 60 });
    expect(res.stars).toBe(2);
    expect(res.cappedByAccuracy).toBe(true);
  });

  it('awards 4 stars at exact boundary C >= 78 and < 90', () => {
    // A = 78, S = 78 (netWpm = 46.8) -> C = 78
    expect(calculateStars({ accuracy: 78, netWpm: 46.8 }).stars).toBe(3); // capped because A < 85
    // A = 86, netWpm = 38 (S = 63.333) -> C = 55.9 + 22.167 = 78.067 -> 4 stars
    expect(calculateStars({ accuracy: 86, netWpm: 38 }).stars).toBe(4);
  });

  it('awards 3 stars at exact boundary C >= 65 and < 78', () => {
    // A = 85, netWpm = 17 (S = 28.33) -> C = 55.25 + 9.916 = 65.166 -> 3 stars
    expect(calculateStars({ accuracy: 85, netWpm: 17 }).stars).toBe(3);
  });

  it('awards 2 stars at exact boundary C >= 50 and < 65', () => {
    // A = 70, netWpm = 8 (S = 13.333) -> C = 45.5 + 4.666 = 50.166 -> 2 stars
    expect(calculateStars({ accuracy: 70, netWpm: 8 }).stars).toBe(2);
  });

  it('awards at least 1 star for every completed test even at 0 WPM / 0 accuracy', () => {
    expect(calculateStars({ accuracy: 0, netWpm: 0 }).stars).toBe(1);
    expect(calculateStars({ accuracy: 50, netWpm: 10 }).stars).toBe(1);
  });
});
