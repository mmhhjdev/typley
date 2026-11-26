import { siteConfig } from '@/config/site';
import type {
  AppearanceSettings,
  GameScoreRecord,
  LessonProgressRecord,
  Locale,
  NotificationSettings,
  PracticeText,
  TestResultRecord,
  TypingSettings,
} from '@/lib/supabase/types';

const PREFIX = siteConfig.storagePrefix; // "typlay:"

export const STORAGE_KEYS = {
  locale: `${PREFIX}locale`,
  appearance: `${PREFIX}appearance`,
  typingSettings: `${PREFIX}typing_settings`,
  notificationSettings: `${PREFIX}notification_settings`,
  guestResults: `${PREFIX}guest_results`,
  lessonProgress: `${PREFIX}lesson_progress`,
  customTexts: `${PREFIX}custom_texts`,
  gameScores: `${PREFIX}game_scores`,
  recoveryCodesHash: `${PREFIX}mfa_recovery_acknowledged`,
} as const;

export const DEFAULT_TYPING_SETTINGS: TypingSettings = {
  defaultLanguage: 'fa',
  defaultLength: 'medium',
  virtualKeyboard: true,
  clickSound: false,
  allowErrorCorrection: true,
  persianNormalization: true,
};

export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  theme: 'light',
  backgroundPattern: true,
  reducedMotion: false,
};

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  dailyReminderEnabled: false,
  dailyReminderTime: '20:00',
  raceInvitations: true,
  weeklyReportEmail: false,
};

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota exceeded
  }
}

export function getStoredLocale(): Locale {
  if (typeof window === 'undefined') return 'fa';
  const raw = window.localStorage.getItem(STORAGE_KEYS.locale);
  return raw === 'en' ? 'en' : 'fa';
}

export function setStoredLocale(locale: Locale): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEYS.locale, locale);
}

export function getStoredAppearance(): AppearanceSettings {
  return safeReadJson(STORAGE_KEYS.appearance, DEFAULT_APPEARANCE_SETTINGS);
}

export function setStoredAppearance(settings: AppearanceSettings): void {
  safeWriteJson(STORAGE_KEYS.appearance, settings);
}

export function getStoredTypingSettings(): TypingSettings {
  return safeReadJson(STORAGE_KEYS.typingSettings, DEFAULT_TYPING_SETTINGS);
}

export function setStoredTypingSettings(settings: TypingSettings): void {
  safeWriteJson(STORAGE_KEYS.typingSettings, settings);
}

export function getStoredNotificationSettings(): NotificationSettings {
  return safeReadJson(
    STORAGE_KEYS.notificationSettings,
    DEFAULT_NOTIFICATION_SETTINGS
  );
}

export function setStoredNotificationSettings(
  settings: NotificationSettings
): void {
  safeWriteJson(STORAGE_KEYS.notificationSettings, settings);
}

export function getGuestResults(): TestResultRecord[] {
  return safeReadJson<TestResultRecord[]>(STORAGE_KEYS.guestResults, []);
}

export function saveGuestResult(result: TestResultRecord): void {
  const existing = getGuestResults();
  if (existing.some((item) => item.client_id === result.client_id)) return;
  const updated = [result, ...existing].slice(0, 100);
  safeWriteJson(STORAGE_KEYS.guestResults, updated);
}

export function clearGuestResults(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEYS.guestResults);
}

export function getStoredLessonProgress(): Record<number, LessonProgressRecord> {
  return safeReadJson<Record<number, LessonProgressRecord>>(
    STORAGE_KEYS.lessonProgress,
    {}
  );
}

export function saveStoredLessonProgress(record: LessonProgressRecord): void {
  const current = getStoredLessonProgress();
  const prev = current[record.lesson_id];
  const merged: LessonProgressRecord = {
    lesson_id: record.lesson_id,
    status:
      prev?.status === 'completed' || record.status === 'completed'
        ? 'completed'
        : record.status,
    best_accuracy: Math.max(prev?.best_accuracy ?? 0, record.best_accuracy),
    best_wpm: Math.max(prev?.best_wpm ?? 0, record.best_wpm),
    updated_at: record.updated_at,
  };
  current[record.lesson_id] = merged;
  safeWriteJson(STORAGE_KEYS.lessonProgress, current);
}

export function getStoredCustomTexts(): PracticeText[] {
  return safeReadJson<PracticeText[]>(STORAGE_KEYS.customTexts, []);
}

export function saveStoredCustomText(text: PracticeText): void {
  const existing = getStoredCustomTexts();
  const filtered = existing.filter((item) => item.id !== text.id);
  safeWriteJson(STORAGE_KEYS.customTexts, [text, ...filtered].slice(0, 50));
}

export function getStoredGameScores(): GameScoreRecord[] {
  return safeReadJson<GameScoreRecord[]>(STORAGE_KEYS.gameScores, []);
}

export function saveStoredGameScore(score: GameScoreRecord): void {
  const existing = getStoredGameScores();
  safeWriteJson(STORAGE_KEYS.gameScores, [score, ...existing].slice(0, 100));
}

export function clearAllTyplayLocalData(): void {
  if (typeof window === 'undefined') return;
  Object.values(STORAGE_KEYS).forEach((key) => {
    window.localStorage.removeItem(key);
  });
}
