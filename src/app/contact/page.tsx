import React from 'react';
import type { Metadata } from 'next';
import { siteConfig, getCanonicalUrl } from '@/config/site';
import { StaticPageClient } from '@/components/static/StaticPageClient';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'تماس با ما',
  description: 'ارتباط با تیم پشتیبانی تایپلی.',
  alternates: { canonical: getCanonicalUrl('/contact/') },
};

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: siteConfig.brand.fa, item: siteConfig.url },
            { '@type': 'ListItem', position: 2, name: 'تماس با ما', item: getCanonicalUrl('/contact/') },
          ],
        }}
      />
      <StaticPageClient page="contact" />
    </>
  );
}
