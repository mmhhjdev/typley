const DEFAULT_DOMAIN = 'typlay.ir';

const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

function normalizeUrl(url: string | undefined): string {
  if (!url) {
    return `https://${DEFAULT_DOMAIN}`;
  }
  const withProtocol = url.startsWith('http://') || url.startsWith('https://')
    ? url
    : `https://${url}`;
  return withProtocol.replace(/\/+$/, '');
}

const resolvedUrl = normalizeUrl(rawSiteUrl);
const resolvedHostname = (() => {
  try {
    return new URL(resolvedUrl).hostname;
  } catch {
    return DEFAULT_DOMAIN;
  }
})();

export const siteConfig = {
  domain: resolvedHostname,
  url: resolvedUrl,
  brand: {
    fa: 'تایپلی',
    en: 'Typlay',
  },
  shortName: {
    fa: 'تایپلی',
    en: 'Typlay',
  },
  description: {
    fa: 'تست سرعت تایپ، آموزش تایپ فارسی و انگلیسی ده‌انگشتی، بازی‌های تایپ و رقابت زنده در تایپلی.',
    en: 'Bilingual Persian and English typing speed test, 100 touch-typing lessons, typing games, and live multiplayer races on Typlay.',
  },
  keywords: {
    fa: [
      'تست سرعت تایپ',
      'آموزش تایپ فارسی',
      'آموزش تایپ انگلیسی',
      'تایپ ده انگشتی',
      'بازی تایپ',
      'تایپلی',
    ],
    en: [
      'typing speed test',
      'persian typing tutor',
      'english touch typing',
      'typing games',
      'live typing race',
      'typlay',
    ],
  },
  email: 'support@typlay.ir',
  analyticsEnabled: process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === 'true',
  storagePrefix: 'typlay:',
} as const;

export function getCanonicalUrl(pathname: string): string {
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const withTrailing = cleanPath.endsWith('/') ? cleanPath : `${cleanPath}/`;
  return `${siteConfig.url}${withTrailing === '//' ? '/' : withTrailing}`;
}
