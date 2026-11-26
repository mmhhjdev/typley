'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useApp } from '@/components/providers/AppProvider';
import { STATIC_PRACTICE_TEXTS } from '@/content/texts';
import { getStoredCustomTexts } from '@/lib/storage/local';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { PracticeText, TextLanguage } from '@/lib/supabase/types';
import { TypingEngine } from './TypingEngine';

export function TestPageClient() {
  const { t, user } = useApp();
  const searchParams = useSearchParams();
  const textIdParam = searchParams.get('textId');
  const langParam = searchParams.get('lang') as TextLanguage | null;

  const [customTexts, setCustomTexts] = useState<PracticeText[]>([]);

  useEffect(() => {
    setCustomTexts(getStoredCustomTexts());
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    supabase
      .from('texts')
      .select('*')
      .eq('source_type', 'ai')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data && data.length > 0) {
          setCustomTexts(data as PracticeText[]);
        }
      });
  }, [user]);

  const allTexts = useMemo(
    () => [...customTexts, ...STATIC_PRACTICE_TEXTS],
    [customTexts]
  );

  const initialText = useMemo(() => {
    if (textIdParam) {
      const found = allTexts.find((item) => item.id === textIdParam);
      if (found) return found;
    }
    if (langParam) {
      const byLang = allTexts.find((item) => item.language === langParam);
      if (byLang) return byLang;
    }
    return allTexts[0];
  }, [allTexts, langParam, textIdParam]);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
          {t.test.title}
        </h1>
        {!user && (
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">
            {t.common.guestModeNotice}
          </p>
        )}
      </div>

      <TypingEngine initialText={initialText} availableTexts={allTexts} />
    </div>
  );
}
