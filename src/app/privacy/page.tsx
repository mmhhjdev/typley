import React from 'react';
import type { Metadata } from 'next';
import { siteConfig, getCanonicalUrl } from '@/config/site';
import { StaticPageClient } from '@/components/static/StaticPageClient';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'حریم خصوصی',
  description: 'سیاست نگهداری و حفاظت از داده‌های کاربران در تایپلی.',
  alternates: { canonical: getCanonicalUrl('/privacy/') },
};

export default function PrivacyPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: siteConfig.brand.fa, item: siteConfig.url },
            { '@type': 'ListItem', position: 2, name: 'حریم خصوصی', item: getCanonicalUrl('/privacy/') },
          ],
        }}
      />
      <StaticPageClient page="privacy" />
    </>
  );
}
