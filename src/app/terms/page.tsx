import React from 'react';
import type { Metadata } from 'next';
import { siteConfig, getCanonicalUrl } from '@/config/site';
import { StaticPageClient } from '@/components/static/StaticPageClient';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'قوانین و شرایط استفاده',
  description: 'شرایط استفاده از سامانه آموزش تایپ و تست سرعت تایپلی.',
  alternates: { canonical: getCanonicalUrl('/terms/') },
};

export default function TermsPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: siteConfig.brand.fa, item: siteConfig.url },
            { '@type': 'ListItem', position: 2, name: 'قوانین', item: getCanonicalUrl('/terms/') },
          ],
        }}
      />
      <StaticPageClient page="terms" />
    </>
  );
}
