import type { WpmBucketPoint } from '@/lib/scoring/metrics';

export type Locale = 'fa' | 'en';
export type ThemeMode = 'light' | 'dark';
export type TextLanguage = 'fa' | 'en' | 'mixed';
export type LengthBucket = 'short' | 'medium' | 'long';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export interface TypingSettings {
  defaultLanguage: TextLanguage;
  defaultLength: LengthBucket;
  virtualKeyboard: boolean;
  clickSound: boolean;
  allowErrorCorrection: boolean;
  persianNormalization: boolean;
}

export interface NotificationSettings {
  dailyReminderEnabled: boolean;
  dailyReminderTime: string; // HH:mm
  raceInvitations: boolean;
  weeklyReportEmail: boolean;
}

export interface AppearanceSettings {
  theme: ThemeMode;
  backgroundPattern: boolean;
  reducedMotion: boolean;
}

export interface UserProfile {
  id: string;
  display_name: string;
  avatar_color: string;
  bio: string;
  locale: Locale;
  theme: ThemeMode;
  created_at: string;
}

export interface TestResultRecord {
  id: string;
  client_id: string;
  user_id?: string | null;
  text_id: string | null;
  language: TextLanguage;
  length_bucket: LengthBucket;
  net_wpm: number;
  gross_wpm: number;
  accuracy: number;
  errors: number;
  corrected_errors: number;
  missed_chars: number;
  elapsed_ms: number;
  stars: number;
  wpm_series: WpmBucketPoint[];
  created_at: string;
}

export interface PracticeText {
  id: string;
  title: string;
  body: string;
  language: TextLanguage;
  category: string;
  difficulty: DifficultyLevel;
  length_bucket: LengthBucket;
  source_type: 'static' | 'ai';
  owner_id: string | null;
  created_at?: string;
}

export interface LessonProgressRecord {
  user_id?: string;
  lesson_id: number;
  status: 'locked' | 'unlocked' | 'completed';
  best_accuracy: number;
  best_wpm: number;
  updated_at: string;
}

export interface LeaderboardEntry {
  display_name: string;
  avatar_color: string;
  net_wpm: number;
  accuracy: number;
  language: TextLanguage;
  length_bucket: LengthBucket;
  period: 'today' | 'week' | 'month' | 'all';
}

export interface GameScoreRecord {
  id?: string;
  user_id?: string;
  game_type: 'falling_words' | 'word_race' | 'letter_hunt' | 'memory_typing';
  language: 'fa' | 'en';
  score: number;
  wpm: number;
  accuracy: number;
  created_at: string;
}
