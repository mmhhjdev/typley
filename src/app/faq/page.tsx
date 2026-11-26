import React from 'react';
import type { Metadata } from 'next';
import { siteConfig, getCanonicalUrl } from '@/config/site';
import { fa } from '@/i18n/fa';
import { StaticPageClient } from '@/components/static/StaticPageClient';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'پرسش‌های متداول',
  description: 'پاسخ به پرسش‌های رایج درباره تست سرعت تایپ، نیم‌فاصله و آموزش تایپ ده‌انگشتی.',
  alternates: { canonical: getCanonicalUrl('/faq/') },
};

export default function FaqPage() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: fa.landing.faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: siteConfig.brand.fa, item: siteConfig.url },
      { '@type': 'ListItem', position: 2, name: 'پرسش‌های متداول', item: getCanonicalUrl('/faq/') },
    ],
  };

  return (
    <>
      <JsonLd data={faqSchema} />
      <JsonLd data={breadcrumbSchema} />
      <StaticPageClient page="faq" />
    </>
  );
}
