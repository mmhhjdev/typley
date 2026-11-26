import { z } from 'zod';

export const FingerIdSchema = z.enum([
  'left-pinky',
  'left-ring',
  'left-middle',
  'left-index',
  'right-index',
  'right-middle',
  'right-ring',
  'right-pinky',
  'thumb',
]);

export type FingerId = z.infer<typeof FingerIdSchema>;

export const LessonTypeSchema = z.enum([
  'lesson',
  'practice',
  'review',
  'game',
  'assessment',
]);

export type LessonType = z.infer<typeof LessonTypeSchema>;

export const LessonSchema = z.object({
  id: z.number().int().min(1).max(100),
  stage: z.number().int().min(1).max(8),
  type: LessonTypeSchema,
  language: z.enum(['fa', 'en', 'mixed']),
  title: z.string().min(2),
  explanation: z.string().min(10),
  targetKeys: z.array(z.string().min(1)).min(1),
  fingerMap: z.record(z.string(), FingerIdSchema),
  drillText: z.string().min(12),
  passThreshold: z.object({
    minAccuracy: z.number().min(60).max(100),
    minWpm: z.number().min(5).max(120),
  }),
  isAssessment: z.boolean(),
});

export type Lesson = z.infer<typeof LessonSchema>;

export interface KeyboardKeySpec {
  code: string;
  labelFa: string;
  labelEn: string;
  finger: FingerId;
  width?: number; // multiplier in units, default 1
  isHome?: boolean;
}

export const KEYBOARD_ROWS: KeyboardKeySpec[][] = [
  [
    { code: 'Backquote', labelFa: 'پ', labelEn: '`', finger: 'left-pinky' },
    { code: 'Digit1', labelFa: '۱', labelEn: '1', finger: 'left-pinky' },
    { code: 'Digit2', labelFa: '۲', labelEn: '2', finger: 'left-ring' },
    { code: 'Digit3', labelFa: '۳', labelEn: '3', finger: 'left-middle' },
    { code: 'Digit4', labelFa: '۴', labelEn: '4', finger: 'left-index' },
    { code: 'Digit5', labelFa: '۵', labelEn: '5', finger: 'left-index' },
    { code: 'Digit6', labelFa: '۶', labelEn: '6', finger: 'right-index' },
    { code: 'Digit7', labelFa: '۷', labelEn: '7', finger: 'right-index' },
    { code: 'Digit8', labelFa: '۸', labelEn: '8', finger: 'right-middle' },
    { code: 'Digit9', labelFa: '۹', labelEn: '9', finger: 'right-ring' },
    { code: 'Digit0', labelFa: '۰', labelEn: '0', finger: 'right-pinky' },
    { code: 'Minus', labelFa: '-', labelEn: '-', finger: 'right-pinky' },
    { code: 'Equal', labelFa: '=', labelEn: '=', finger: 'right-pinky' },
    { code: 'Backspace', labelFa: '⌫', labelEn: '⌫', finger: 'right-pinky', width: 1.75 },
  ],
  [
    { code: 'Tab', labelFa: 'Tab', labelEn: 'Tab', finger: 'left-pinky', width: 1.4 },
    { code: 'KeyQ', labelFa: 'ض', labelEn: 'q', finger: 'left-pinky' },
    { code: 'KeyW', labelFa: 'ص', labelEn: 'w', finger: 'left-ring' },
    { code: 'KeyE', labelFa: 'ث', labelEn: 'e', finger: 'left-middle' },
    { code: 'KeyR', labelFa: 'ق', labelEn: 'r', finger: 'left-index' },
    { code: 'KeyT', labelFa: 'ف', labelEn: 't', finger: 'left-index' },
    { code: 'KeyY', labelFa: 'غ', labelEn: 'y', finger: 'right-index' },
    { code: 'KeyU', labelFa: 'ع', labelEn: 'u', finger: 'right-index' },
    { code: 'KeyI', labelFa: 'ه', labelEn: 'i', finger: 'right-middle' },
    { code: 'KeyO', labelFa: 'خ', labelEn: 'o', finger: 'right-ring' },
    { code: 'KeyP', labelFa: 'ح', labelEn: 'p', finger: 'right-pinky' },
    { code: 'BracketLeft', labelFa: 'ج', labelEn: '[', finger: 'right-pinky' },
    { code: 'BracketRight', labelFa: 'چ', labelEn: ']', finger: 'right-pinky' },
    { code: 'Backslash', labelFa: '\\', labelEn: '\\', finger: 'right-pinky', width: 1.35 },
  ],
  [
    { code: 'CapsLock', labelFa: 'Caps', labelEn: 'Caps', finger: 'left-pinky', width: 1.65 },
    { code: 'KeyA', labelFa: 'ش', labelEn: 'a', finger: 'left-pinky', isHome: true },
    { code: 'KeyS', labelFa: 'س', labelEn: 's', finger: 'left-ring', isHome: true },
    { code: 'KeyD', labelFa: 'ی', labelEn: 'd', finger: 'left-middle', isHome: true },
    { code: 'KeyF', labelFa: 'ب', labelEn: 'f', finger: 'left-index', isHome: true },
    { code: 'KeyG', labelFa: 'ل', labelEn: 'g', finger: 'left-index' },
    { code: 'KeyH', labelFa: 'ا', labelEn: 'h', finger: 'right-index' },
    { code: 'KeyJ', labelFa: 'ت', labelEn: 'j', finger: 'right-index', isHome: true },
    { code: 'KeyK', labelFa: 'ن', labelEn: 'k', finger: 'right-middle', isHome: true },
    { code: 'KeyL', labelFa: 'م', labelEn: 'l', finger: 'right-ring', isHome: true },
    { code: 'Semicolon', labelFa: 'ک', labelEn: ';', finger: 'right-pinky', isHome: true },
    { code: 'Quote', labelFa: 'گ', labelEn: "'", finger: 'right-pinky' },
    { code: 'Enter', labelFa: '↵', labelEn: '↵', finger: 'right-pinky', width: 2.1 },
  ],
  [
    { code: 'ShiftLeft', labelFa: 'Shift', labelEn: 'Shift', finger: 'left-pinky', width: 2.2 },
    { code: 'KeyZ', labelFa: 'ظ', labelEn: 'z', finger: 'left-pinky' },
    { code: 'KeyX', labelFa: 'ط', labelEn: 'x', finger: 'left-ring' },
    { code: 'KeyC', labelFa: 'ز', labelEn: 'c', finger: 'left-middle' },
    { code: 'KeyV', labelFa: 'ر', labelEn: 'v', finger: 'left-index' },
    { code: 'KeyB', labelFa: 'ذ', labelEn: 'b', finger: 'left-index' },
    { code: 'KeyN', labelFa: 'د', labelEn: 'n', finger: 'right-index' },
    { code: 'KeyM', labelFa: 'ئ', labelEn: 'm', finger: 'right-index' },
    { code: 'Comma', labelFa: 'و', labelEn: ',', finger: 'right-middle' },
    { code: 'Period', labelFa: '.', labelEn: '.', finger: 'right-ring' },
    { code: 'Slash', labelFa: '/', labelEn: '/', finger: 'right-pinky' },
    { code: 'ShiftRight', labelFa: 'Shift', labelEn: 'Shift', finger: 'right-pinky', width: 2.55 },
  ],
  [
    { code: 'Space', labelFa: 'فاصله', labelEn: 'Space', finger: 'thumb', width: 7.5 },
  ],
];

export const FINGER_COLORS: Record<FingerId, string> = {
  'left-pinky': '#EF4444',
  'left-ring': '#F59E0B',
  'left-middle': '#10B981',
  'left-index': '#3B82F6',
  'right-index': '#6366F1',
  'right-middle': '#10B981',
  'right-ring': '#F59E0B',
  'right-pinky': '#EF4444',
  'thumb': '#FF7A1A',
};

export const CHAR_TO_FINGER: Record<string, FingerId> = (() => {
  const map: Record<string, FingerId> = {
    ' ': 'thumb',
    '\u200C': 'left-index',
    '،': 'right-index',
    '؛': 'right-pinky',
    '؟': 'right-pinky',
    'آ': 'right-index',
    'ژ': 'right-pinky',
    'پ': 'left-pinky',
    'ء': 'right-index',
  };
  for (const row of KEYBOARD_ROWS) {
    for (const k of row) {
      map[k.labelFa] = k.finger;
      map[k.labelEn] = k.finger;
      map[k.labelEn.toUpperCase()] = k.finger;
    }
  }
  return map;
})();
