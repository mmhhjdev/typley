import React from 'react';
import type { Metadata } from 'next';
import { siteConfig, getCanonicalUrl } from '@/config/site';
import { GamesClient } from '@/features/games/GamesClient';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'بازی‌های تایپ فارسی و انگلیسی',
  description:
    'تقویت سرعت و دقت تایپ با بازی کلمات در حال سقوط، مسابقه کمبو، شکار حروف و تایپ حافظه.',
  alternates: {
    canonical: getCanonicalUrl('/games/'),
  },
};

export default function GamesPage() {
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
        name: 'بازی‌ها',
        item: getCanonicalUrl('/games/'),
      },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <GamesClient />
    </>
  );
}
