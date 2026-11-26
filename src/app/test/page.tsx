import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { siteConfig, getCanonicalUrl } from '@/config/site';
import { TestPageClient } from '@/features/typing/TestPageClient';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'تست سرعت تایپ فارسی و انگلیسی',
  description:
    'سنجش سرعت تایپ خالص و ناخالص، دقت و نمودار لحظه‌ای با پشتیبانی از نیم‌فاصله در تایپلی.',
  alternates: {
    canonical: getCanonicalUrl('/test/'),
  },
};

export default function TestPage() {
  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: `${siteConfig.brand.fa} - تست سرعت تایپ`,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'All',
    url: getCanonicalUrl('/test/'),
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'IRR',
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: siteConfig.brand.fa,
        item: siteConfig.url,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'تست سرعت تایپ',
        item: getCanonicalUrl('/test/'),
      },
    ],
  };

  return (
    <>
      <JsonLd data={webAppSchema} />
      <JsonLd data={breadcrumbSchema} />
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-[var(--text-muted)]">
            در حال بارگذاری...
          </div>
        }
      >
        <TestPageClient />
      </Suspense>
    </>
  );
}
