import React from 'react';
import type { Metadata } from 'next';
import { siteConfig, getCanonicalUrl } from '@/config/site';
import { TextsLibraryClient } from '@/features/texts/TextsLibraryClient';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'کتابخانه متن‌های تمرینی تایپ',
  description:
    'مجموعه متن‌های فارسی، انگلیسی و ترکیبی دسته‌بندی‌شده برای تمرین و افزایش سرعت تایپ.',
  alternates: {
    canonical: getCanonicalUrl('/texts/'),
  },
};

export default function TextsPage() {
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
        name: 'کتابخانه متن',
        item: getCanonicalUrl('/texts/'),
      },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <TextsLibraryClient />
    </>
  );
}
