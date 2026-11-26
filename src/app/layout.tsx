import type { Metadata, Viewport } from 'next';
import './globals.css';
import { siteConfig } from '@/config/site';
import { AppProvider } from '@/components/providers/AppProvider';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { ServiceWorkerManager } from '@/components/pwa/ServiceWorkerManager';

export const viewport: Viewport = {
  themeColor: '#FF7A1A',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.brand.fa} — تست سرعت تایپ و آموزش تایپ ده‌انگشتی`,
    template: `%s | ${siteConfig.brand.fa}`,
  },
  description: siteConfig.description.fa,
  keywords: [...siteConfig.keywords.fa, ...siteConfig.keywords.en],
  manifest: '/manifest.webmanifest',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'fa_IR',
    alternateLocale: 'en_US',
    url: siteConfig.url,
    siteName: siteConfig.brand.fa,
    title: `${siteConfig.brand.fa} — تست سرعت تایپ و آموزش تایپ فارسی و انگلیسی`,
    description: siteConfig.description.fa,
    images: [
      {
        url: '/og.png',
        width: 1200,
        height: 630,
        alt: `${siteConfig.brand.fa} - ${siteConfig.brand.en}`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${siteConfig.brand.fa} — تست سرعت تایپ و آموزش تایپ`,
    description: siteConfig.description.fa,
    images: ['/og.png'],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: siteConfig.shortName.fa,
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

const supabaseOrigin = (() => {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw || raw.includes('your-project-ref')) return '';
  try {
    return new URL(raw).origin;
  } catch {
    return '';
  }
})();

const supabaseWssOrigin = supabaseOrigin
  ? supabaseOrigin.replace(/^https?:\/\//, 'wss://')
  : '';

const isDev = process.env.NODE_ENV !== 'production';

const cspContent = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co ${supabaseOrigin} ${supabaseWssOrigin} https://challenges.cloudflare.com${isDev ? ' ws: wss:' : ''}`.trim(),
  "img-src 'self' data: blob:",
  "font-src 'self'",
  'frame-src https://challenges.cloudflare.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <meta httpEquiv="Content-Security-Policy" content={cspContent} />
        <link rel="manifest" href="/manifest.webmanifest" />
      </head>
      <body>
        <AppProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <ServiceWorkerManager />
        </AppProvider>
      </body>
    </html>
  );
}
