'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  Gamepad2,
  Gauge,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const FEATURE_ICONS = [
  Gauge,
  BookOpen,
  Gamepad2,
  Sparkles,
  BarChart3,
  Trophy,
];

const PREVIEW_SAMPLE_FA = 'تایپ ده‌انگشتی سرعت و تمرکز شما را دوچندان می‌کند.';
const PREVIEW_SAMPLE_EN = 'Touch typing turns steady rhythm into effortless speed.';

export function LandingContent() {
  const { t, locale, appearance, user } = useApp();
  const osReducedMotion = useReducedMotion();
  const disableMotion = osReducedMotion || appearance.reducedMotion;

  const sampleText = locale === 'en' ? PREVIEW_SAMPLE_EN : PREVIEW_SAMPLE_FA;
  const [typedCount, setTypedCount] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [interactive, setInteractive] = useState(false);

  // Subtle animated preview typing demo until user clicks to type directly
  useEffect(() => {
    if (interactive) return;
    if (disableMotion) {
      setTypedCount(Math.min(18, sampleText.length));
      return;
    }
    const timer = window.setInterval(() => {
      setTypedCount((prev) => (prev >= sampleText.length ? 0 : prev + 1));
    }, 115);
    return () => window.clearInterval(timer);
  }, [interactive, disableMotion, sampleText]);

  const activeText = interactive ? userInput : sampleText.slice(0, typedCount);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-16 space-y-20">
      {/* 1. Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.3] text-[var(--text)]">
            {t.landing.heroTitle}
          </h1>
          <p className="text-base sm:text-lg text-[var(--text-muted)] leading-relaxed max-w-xl">
            {t.landing.heroSubtitle}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button asChild size="lg">
              <Link href="/test/">{t.landing.primaryCta}</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href={user ? '/dashboard/' : '/login/'}>
                {user ? t.nav.dashboard : t.landing.secondaryCta}
              </Link>
            </Button>
          </div>
        </div>

        {/* Animated / Interactive Hero Typing Preview */}
        <motion.div
          initial={disableMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="lg:col-span-6"
        >
          <div
            onClick={() => {
              setInteractive(true);
            }}
            className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-soft)] space-y-4"
          >
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)] border-b border-[var(--border)] pb-3">
              <span>{t.landing.previewLabel}</span>
              <span className="tabular-nums text-[var(--brand-orange-text)] font-medium">
                {Math.round((activeText.length / sampleText.length) * 100)}%
              </span>
            </div>

            <div
              className={`text-lg sm:text-xl leading-[2] ${
                locale === 'en' ? 'font-typing-en' : 'font-typing-fa'
              }`}
            >
              {Array.from(sampleText).map((ch, idx) => {
                const isTyped = idx < activeText.length;
                const isOk = isTyped && activeText[idx] === ch;
                const isCaret = idx === activeText.length;
                return (
                  <span
                    key={idx}
                    className={`relative ${
                      isTyped
                        ? isOk
                          ? 'text-[var(--typing-correct-text)] bg-[var(--typing-correct-bg)] rounded-[2px]'
                          : 'text-[var(--typing-wrong-text)] bg-[var(--typing-wrong-bg)] underline decoration-[#DC2626]'
                        : 'text-[var(--typing-untyped)]'
                    }`}
                  >
                    {isCaret && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1 bottom-1 start-0 w-[2px] bg-[var(--brand-orange)]"
                      />
                    )}
                    {ch}
                  </span>
                );
              })}
            </div>

            <div className="pt-2">
              <input
                type="text"
                value={interactive ? userInput : ''}
                onFocus={() => setInteractive(true)}
                onChange={(e) =>
                  setUserInput(e.target.value.slice(0, sampleText.length))
                }
                placeholder={t.landing.previewHint}
                aria-label={t.landing.previewLabel}
                className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)]"
              />
            </div>
          </div>
        </motion.div>
      </section>

      {/* 2. Feature Grid */}
      <section className="space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
            {t.landing.featuresTitle}
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-muted)]">
            {t.landing.featuresSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {t.landing.features.map((feat, idx) => {
            const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length];
            return (
              <Card
                key={feat.title}
                className="transition-colors hover:border-[var(--brand-orange)]"
              >
                <CardHeader className="pb-2">
                  <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--brand-orange-soft)] text-[var(--brand-orange-text)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-base">{feat.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    {feat.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 3. Why Typlay (with screenshot placeholders) */}
      <section className="space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
            {t.landing.whyTitle}
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-muted)]">
            {t.landing.whySubtitle}
          </p>
        </div>

        <div className="space-y-8">
          {t.landing.whyItems.map((item, index) => (
            <div
              key={item.title}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-[var(--shadow-sm)]"
            >
              <div
                className={`lg:col-span-5 space-y-3 ${
                  index % 2 === 1 ? 'lg:order-2' : ''
                }`}
              >
                <span className="text-xs font-semibold text-[var(--brand-orange-text)]">
                  0{index + 1}
                </span>
                <h3 className="font-display text-xl font-bold text-[var(--text)]">
                  {item.title}
                </h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  {item.description}
                </p>
              </div>
              <div
                className={`lg:col-span-7 ${index % 2 === 1 ? 'lg:order-1' : ''}`}
              >
                {/* Screenshot placeholder frame */}
                <div
                  role="img"
                  aria-label={item.placeholderLabel}
                  className="flex min-h-[210px] flex-col items-center justify-center rounded-[14px] border border-dashed border-[var(--border)] bg-[var(--surface-muted)] p-6 text-center"
                >
                  <div className="mb-3 h-2 w-24 rounded-full bg-[var(--brand-orange)]/30" />
                  <p className="text-sm font-medium text-[var(--text-muted)]">
                    {item.placeholderLabel}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. SEO Educational Copy */}
      <section className="rounded-[20px] border border-[var(--border)] bg-[var(--brand-orange-soft)] p-6 sm:p-8 space-y-3">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text)]">
          {t.landing.seoSectionTitle}
        </h2>
        <p className="text-sm sm:text-base text-[var(--text)] leading-relaxed max-w-4xl">
          {t.landing.seoSectionBody}
        </p>
      </section>

      {/* 5. FAQ Accordion */}
      <section className="space-y-6">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
          {t.landing.faqTitle}
        </h2>
        <Card>
          <CardContent className="pt-2">
            <Accordion type="single" collapsible>
              {t.landing.faqs.map((faq, idx) => (
                <AccordionItem key={idx} value={`faq-${idx}`}>
                  <AccordionTrigger>{faq.q}</AccordionTrigger>
                  <AccordionContent>{faq.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
