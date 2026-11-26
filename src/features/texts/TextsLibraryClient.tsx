'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/components/providers/AppProvider';
import { STATIC_PRACTICE_TEXTS } from '@/content/texts';
import { getStoredCustomTexts } from '@/lib/storage/local';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type {
  DifficultyLevel,
  LengthBucket,
  PracticeText,
  TextLanguage,
} from '@/lib/supabase/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

export function TextsLibraryClient() {
  const { t, user } = useApp();
  const [customTexts, setCustomTexts] = useState<PracticeText[]>([]);
  const [langFilter, setLangFilter] = useState<TextLanguage | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<
    DifficultyLevel | 'all'
  >('all');
  const [lengthFilter, setLengthFilter] = useState<LengthBucket | 'all'>('all');
  const [query, setQuery] = useState('');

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
        if (data && data.length > 0) setCustomTexts(data as PracticeText[]);
      });
  }, [user]);

  const allTexts = useMemo(
    () => [...customTexts, ...STATIC_PRACTICE_TEXTS],
    [customTexts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allTexts.filter((item) => {
      if (langFilter !== 'all' && item.language !== langFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter)
        return false;
      if (difficultyFilter !== 'all' && item.difficulty !== difficultyFilter)
        return false;
      if (lengthFilter !== 'all' && item.length_bucket !== lengthFilter)
        return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.body.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    allTexts,
    categoryFilter,
    difficultyFilter,
    langFilter,
    lengthFilter,
    query,
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
          {t.texts.title}
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-muted)]">
          {t.texts.subtitle}
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.common.search}
          aria-label={t.common.search}
        />
        <Select
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value as TextLanguage | 'all')}
          aria-label={t.test.chooseLanguage}
        >
          <option value="all">{t.common.all}</option>
          <option value="fa">{t.common.persian}</option>
          <option value="en">{t.common.english}</option>
          <option value="mixed">{t.common.mixed}</option>
        </Select>
        <Select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label={t.common.filter}
        >
          <option value="all">{t.texts.categories.all}</option>
          <option value="literature">{t.texts.categories.literature}</option>
          <option value="technology">{t.texts.categories.technology}</option>
          <option value="daily">{t.texts.categories.daily}</option>
          <option value="programming">{t.texts.categories.programming}</option>
          <option value="science">{t.texts.categories.science}</option>
          <option value="ai">{t.texts.categories.ai}</option>
        </Select>
        <Select
          value={difficultyFilter}
          onChange={(e) =>
            setDifficultyFilter(e.target.value as DifficultyLevel | 'all')
          }
          aria-label={t.ai.difficultyLabel}
        >
          <option value="all">{t.common.all}</option>
          <option value="beginner">{t.common.beginner}</option>
          <option value="intermediate">{t.common.intermediate}</option>
          <option value="advanced">{t.common.advanced}</option>
        </Select>
        <Select
          value={lengthFilter}
          onChange={(e) =>
            setLengthFilter(e.target.value as LengthBucket | 'all')
          }
          aria-label={t.test.chooseLength}
        >
          <option value="all">{t.common.all}</option>
          <option value="short">{t.common.short}</option>
          <option value="medium">{t.common.medium}</option>
          <option value="long">{t.common.long}</option>
        </Select>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--text-muted)]">
          {t.common.empty}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="text-xs text-[var(--text-muted)]">
                  {item.language === 'fa'
                    ? t.common.persian
                    : item.language === 'en'
                      ? t.common.english
                      : t.common.mixed}{' '}
                  · {t.common[item.difficulty]} · {t.common[item.length_bucket]}
                </div>
                <CardTitle className="text-base">{item.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p
                  dir={item.language === 'en' ? 'ltr' : 'rtl'}
                  className="line-clamp-3 text-sm text-[var(--text-muted)] leading-relaxed"
                >
                  {item.body}
                </p>
                <Button asChild className="w-full" size="sm">
                  <Link href={`/test/?textId=${encodeURIComponent(item.id)}`}>
                    {t.texts.startPractice}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
