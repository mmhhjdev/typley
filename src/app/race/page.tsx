import React from 'react';
import type { Metadata } from 'next';
import { siteConfig, getCanonicalUrl } from '@/config/site';
import { RaceClient } from '@/features/race/RaceClient';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'رقابت زنده تایپ',
  description:
    'ساخت اتاق رقابت آنلاین یا پیوستن با کد و مسابقه هم‌زمان سرعت تایپ با دیگران.',
  alternates: {
    canonical: getCanonicalUrl('/race/'),
  },
};

export default function RacePage() {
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
        name: 'رقابت زنده',
        item: getCanonicalUrl('/race/'),
      },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <RaceClient />
    </>
  );
}
