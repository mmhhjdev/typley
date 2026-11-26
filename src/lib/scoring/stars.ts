export type StarRating = 1 | 2 | 3 | 4 | 5;

export interface StarCalculationInput {
  accuracy: number; // 0 to 100
  netWpm: number;   // >= 0
}

export interface StarResult {
  stars: StarRating;
  compositeScore: number;
  speedComponent: number;
  cappedByAccuracy: boolean;
  messageKey:
    | 'star1_accuracy'
    | 'star1_speed'
    | 'star2'
    | 'star3'
    | 'star4'
    | 'star5';
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), max);
}

/**
 * Exact Typlay star rating formula:
 * - A = accuracy percentage (0 to 100)
 * - S = min(netWPM / 60, 1) * 100
 * - C = 0.65 * A + 0.35 * S
 * - Stars: 5 if C >= 90, 4 if C >= 78, 3 if C >= 65, 2 if C >= 50, otherwise 1
 * - Caps: if accuracy < 85 -> capped at 3; if accuracy < 70 -> capped at 2
 * - Every completed test earns at least 1 star.
 */
export function calculateStars(input: StarCalculationInput): StarResult {
  const A = clamp(input.accuracy, 0, 100);
  const netWpm = Math.max(0, Number.isFinite(input.netWpm) ? input.netWpm : 0);
  const S = Math.min(netWpm / 60, 1) * 100;
  const C = 0.65 * A + 0.35 * S;

  let rawStars: StarRating;
  if (C >= 90) rawStars = 5;
  else if (C >= 78) rawStars = 4;
  else if (C >= 65) rawStars = 3;
  else if (C >= 50) rawStars = 2;
  else rawStars = 1;

  let finalStars: StarRating = rawStars;
  let cappedByAccuracy = false;

  if (A < 70 && finalStars > 2) {
    finalStars = 2;
    cappedByAccuracy = true;
  } else if (A < 85 && finalStars > 3) {
    finalStars = 3;
    cappedByAccuracy = true;
  }

  let messageKey: StarResult['messageKey'];
  if (finalStars === 5) {
    messageKey = 'star5';
  } else if (finalStars === 4) {
    messageKey = 'star4';
  } else if (finalStars === 3) {
    messageKey = 'star3';
  } else if (finalStars === 2) {
    messageKey = 'star2';
  } else if (A < 80) {
    messageKey = 'star1_accuracy';
  } else {
    messageKey = 'star1_speed';
  }

  return {
    stars: finalStars,
    compositeScore: Math.round(C * 100) / 100,
    speedComponent: Math.round(S * 100) / 100,
    cappedByAccuracy,
    messageKey,
  };
}
