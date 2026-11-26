'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { Sparkles } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { saveStoredCustomText } from '@/lib/storage/local';
import {
  getSupabaseBrowserClient,
  getSupabaseEdgeFunctionUrl,
} from '@/lib/supabase/client';
import type {
  DifficultyLevel,
  LengthBucket,
  PracticeText,
  TextLanguage,
} from '@/lib/supabase/types';

const GenerateResponseSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(10),
  remainingQuota: z.number().int().min(0).optional(),
});

export function AiGeneratorClient() {
  const { t, user, pushToast } = useApp();
  const router = useRouter();

  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState<TextLanguage>('fa');
  const [lengthBucket, setLengthBucket] = useState<LengthBucket>('medium');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [remainingQuota, setRemainingQuota] = useState<number | null>(null);
  const [generated, setGenerated] = useState<{
    id: string;
    title: string;
    body: string;
  } | null>(null);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    const today = new Date().toISOString().split('T')[0];
    supabase
      .from('ai_usage')
      .select('count')
      .eq('user_id', user.id)
      .eq('day', today)
      .maybeSingle()
      .then(({ data }) => {
        const used = data?.count ?? 0;
        setRemainingQuota(Math.max(0, 15 - used));
      });
  }, [user]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (topic.trim().length < 2) {
      setErrorMsg(t.common.error);
      return;
    }

    const supabase = getSupabaseBrowserClient();
    const fnUrl = getSupabaseEdgeFunctionUrl('generate-text');
    if (!supabase || !user || !fnUrl) {
      setErrorMsg(t.ai.loginRequired);
      return;
    }

    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setErrorMsg(t.ai.loginRequired);
        return;
      }

      const res = await fetch(fnUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          topic: topic.trim(),
          language,
          length_bucket: lengthBucket,
          difficulty,
        }),
      });

      const raw = await res.json();
      if (!res.ok) {
        setErrorMsg(raw?.error || t.common.error);
        return;
      }

      const parsed = GenerateResponseSchema.parse(raw);
      if (typeof parsed.remainingQuota === 'number') {
        setRemainingQuota(parsed.remainingQuota);
      }

      const newId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? `ai-${crypto.randomUUID()}`
          : `ai-${Date.now()}`;

      setGenerated({
        id: newId,
        title: parsed.title,
        body: parsed.body,
      });
    } catch {
      setErrorMsg(t.common.error);
    } finally {
      setLoading(false);
    }
  };

  const buildPracticeRecord = (): PracticeText | null => {
    if (!generated) return null;
    return {
      id: generated.id,
      title: generated.title,
      body: generated.body,
      language,
      category: 'ai',
      difficulty,
      length_bucket: lengthBucket,
      source_type: 'ai',
      owner_id: user?.id ?? null,
    };
  };

  const handleSaveToLibrary = async () => {
    const rec = buildPracticeRecord();
    if (!rec) return;
    saveStoredCustomText(rec);
    const supabase = getSupabaseBrowserClient();
    if (supabase && user) {
      await supabase.from('texts').upsert({
        id: rec.id,
        title: rec.title,
        body: rec.body,
        language: rec.language,
        category: rec.category,
        difficulty: rec.difficulty,
        length_bucket: rec.length_bucket,
        source_type: 'ai',
        owner_id: user.id,
      });
    }
    pushToast({ message: t.ai.savedSuccess, variant: 'success' });
  };

  const handlePracticeNow = async () => {
    const rec = buildPracticeRecord();
    if (!rec) return;
    saveStoredCustomText(rec);
    router.push(`/test/?textId=${encodeURIComponent(rec.id)}`);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
          {t.ai.title}
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-muted)]">
          {t.ai.subtitle}
        </p>
      </div>

      {!user ? (
        <Card className="p-6 space-y-4">
          <p className="text-sm text-[var(--text)]">{t.ai.loginRequired}</p>
          <Button asChild>
            <Link href="/login/">{t.nav.login}</Link>
          </Button>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-base">{t.ai.generateBtn}</CardTitle>
            {remainingQuota !== null && (
              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                {t.ai.quotaLabel}:{' '}
                <strong className="text-[var(--brand-orange-text)]">
                  {remainingQuota}
                </strong>
              </span>
            )}
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGenerate} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="ai-topic"
                  className="block text-sm font-medium text-[var(--text)]"
                >
                  {t.ai.topicLabel}
                </label>
                <Textarea
                  id="ai-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder={t.ai.topicPlaceholder}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="ai-lang"
                    className="block text-xs font-medium text-[var(--text-muted)]"
                  >
                    {t.ai.languageLabel}
                  </label>
                  <Select
                    id="ai-lang"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as TextLanguage)}
                  >
                    <option value="fa">{t.common.persian}</option>
                    <option value="en">{t.common.english}</option>
                    <option value="mixed">{t.common.mixed}</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="ai-len"
                    className="block text-xs font-medium text-[var(--text-muted)]"
                  >
                    {t.ai.lengthLabel}
                  </label>
                  <Select
                    id="ai-len"
                    value={lengthBucket}
                    onChange={(e) =>
                      setLengthBucket(e.target.value as LengthBucket)
                    }
                  >
                    <option value="short">{t.common.short}</option>
                    <option value="medium">{t.common.medium}</option>
                    <option value="long">{t.common.long}</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="ai-diff"
                    className="block text-xs font-medium text-[var(--text-muted)]"
                  >
                    {t.ai.difficultyLabel}
                  </label>
                  <Select
                    id="ai-diff"
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as DifficultyLevel)
                    }
                  >
                    <option value="beginner">{t.common.beginner}</option>
                    <option value="intermediate">{t.common.intermediate}</option>
                    <option value="advanced">{t.common.advanced}</option>
                  </Select>
                </div>
              </div>

              {errorMsg && (
                <p role="alert" className="text-sm text-[#DC2626]">
                  {errorMsg}
                </p>
              )}

              <Button type="submit" disabled={loading}>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{loading ? t.ai.generating : t.ai.generateBtn}</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {generated && (
        <Card className="rounded-[20px]">
          <CardHeader>
            <div className="text-xs text-[var(--brand-orange-text)]">
              {t.ai.previewTitle}
            </div>
            <CardTitle>{generated.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p
              dir={language === 'en' ? 'ltr' : 'rtl'}
              className={`text-base sm:text-lg leading-[2] text-[var(--text)] ${
                language === 'en' ? 'font-typing-en' : 'font-typing-fa'
              }`}
            >
              {generated.body}
            </p>
            <div className="flex flex-wrap gap-3">
              <Button type="button" onClick={handlePracticeNow}>
                {t.ai.practiceNow}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleSaveToLibrary}
              >
                {t.ai.saveToLibrary}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
