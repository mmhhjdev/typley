import React from 'react';
import type { Metadata } from 'next';
import { siteConfig, getCanonicalUrl } from '@/config/site';
import { loadAllLessons } from '@/features/lessons/loader';
import { LessonsListClient } from '@/features/lessons/LessonsListClient';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'آموزش تایپ ده‌انگشتی (۱۰۰ درس)',
  description:
    '۱۰۰ درس آموزش تایپ فارسی و انگلیسی در ۸ مرحله از ردیف خانه تا آزمون‌های نهایی همراه با نقشه تعاملی انگشتان.',
  alternates: {
    canonical: getCanonicalUrl('/lessons/'),
  },
};

export default function LessonsPage() {
  const lessons = loadAllLessons();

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
        name: 'درس‌ها',
        item: getCanonicalUrl('/lessons/'),
      },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <LessonsListClient lessons={lessons} />
    </>
  );
}
