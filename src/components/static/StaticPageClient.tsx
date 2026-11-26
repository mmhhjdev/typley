'use client';

import React, { useState } from 'react';
import { useApp } from '@/components/providers/AppProvider';
import { siteConfig } from '@/config/site';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

export function StaticPageClient({
  page,
}: {
  page: 'about' | 'faq' | 'privacy' | 'terms' | 'contact';
}) {
  const { t, pushToast } = useApp();
  const [contactSent, setContactSent] = useState(false);

  if (page === 'faq') {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
          {t.staticPages.faq.title}
        </h1>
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
      </div>
    );
  }

  const pageData = t.staticPages[page];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
        {pageData.title}
      </h1>
      <Card>
        <CardContent className="p-6 space-y-4 text-sm sm:text-base leading-relaxed text-[var(--text)]">
          <p>{pageData.body}</p>
          <p className="rounded-[12px] border border-dashed border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs text-[var(--text-muted)]">
            {pageData.placeholder}
          </p>

          {page === 'contact' && (
            <div className="pt-4 space-y-4">
              <p className="text-sm text-[var(--text-muted)]">
                Email:{' '}
                <a
                  href={`mailto:${siteConfig.email}`}
                  className="text-[var(--brand-orange-text)] underline"
                >
                  {siteConfig.email}
                </a>
              </p>
              {contactSent ? (
                <p className="text-sm font-medium text-[#16A34A]">
                  {t.staticPages.contact.messageSent}
                </p>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setContactSent(true);
                    pushToast({ message: t.staticPages.contact.messageSent });
                  }}
                  className="space-y-3 max-w-lg"
                >
                  <Input
                    type="email"
                    required
                    dir="ltr"
                    placeholder={t.auth.emailPlaceholder}
                    aria-label={t.auth.emailLabel}
                  />
                  <Textarea required placeholder={t.staticPages.contact.title} />
                  <Button type="submit">{t.common.save}</Button>
                </form>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
