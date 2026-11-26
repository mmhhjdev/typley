import React from 'react';
import type { Metadata } from 'next';
import { siteConfig, getCanonicalUrl } from '@/config/site';
import { StaticPageClient } from '@/components/static/StaticPageClient';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'درباره تایپلی',
  description: 'آشنایی با پلتفرم آموزش تایپ ده‌انگشتی و تست سرعت تایپ تایپلی.',
  alternates: { canonical: getCanonicalUrl('/about/') },
};

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: siteConfig.brand.fa, item: siteConfig.url },
            { '@type': 'ListItem', position: 2, name: 'درباره ما', item: getCanonicalUrl('/about/') },
          ],
        }}
      />
      <StaticPageClient page="about" />
    </>
  );
}
