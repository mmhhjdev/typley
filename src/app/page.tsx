import type { Metadata } from 'next';
import { siteConfig, getCanonicalUrl } from '@/config/site';
import { LandingContent } from '@/components/landing/LandingContent';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: `${siteConfig.brand.fa} — تست سرعت تایپ و آموزش تایپ فارسی و انگلیسی`,
  description: siteConfig.description.fa,
  alternates: {
    canonical: getCanonicalUrl('/'),
  },
};

export default function HomePage() {
  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteConfig.brand.fa,
    alternateName: siteConfig.brand.en,
    url: siteConfig.url,
    inLanguage: ['fa', 'en'],
  };

  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteConfig.brand.fa,
    url: siteConfig.url,
    logo: `${siteConfig.url}/pwa-512x512.png`,
  };

  return (
    <>
      <JsonLd data={websiteSchema} />
      <JsonLd data={organizationSchema} />
      <LandingContent />
    </>
  );
}
