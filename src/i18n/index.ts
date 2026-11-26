import { fa } from './fa';
import { en } from './en';
import type { Locale } from '@/lib/supabase/types';

export function getDictionary(locale: Locale) {
  return locale === 'en' ? en : fa;
}

export { fa, en };
export type { Dictionary } from './en';
