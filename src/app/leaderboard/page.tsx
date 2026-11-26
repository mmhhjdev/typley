import React from 'react';
import type { Metadata } from 'next';
import { siteConfig, getCanonicalUrl } from '@/config/site';
import { LeaderboardClient } from '@/features/leaderboard/LeaderboardClient';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'جدول برترین‌های تایپلی',
  description: 'رتبه‌بندی عادلانه سریع‌ترین تایپیست‌ها بر اساس زبان و طول متن.',
  alternates: {
    canonical: getCanonicalUrl('/leaderboard/'),
  },
};

export default function LeaderboardPage() {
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
        name: 'برترین‌ها',
        item: getCanonicalUrl('/leaderboard/'),
      },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <LeaderboardClient />
    </>
  );
}
