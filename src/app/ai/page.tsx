import React from 'react';
import type { Metadata } from 'next';
import { siteConfig, getCanonicalUrl } from '@/config/site';
import { AiGeneratorClient } from '@/features/ai/AiGeneratorClient';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'تولید متن تمرینی هوشمند',
  description:
    'ساخت متن تمرینی تایپ بر اساس موضوع، متن حفظی، زبان و سطح سختی دلخواه.',
  alternates: {
    canonical: getCanonicalUrl('/ai/'),
  },
};

export default function AiPage() {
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
        name: 'متن هوشمند',
        item: getCanonicalUrl('/ai/'),
      },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <AiGeneratorClient />
    </>
  );
}
