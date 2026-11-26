'use client';

import React from 'react';
import Link from 'next/link';
import { Globe, Moon, Sun } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { TyplayLogo } from '@/components/brand/TyplayLogo';
import { PWAInstallButton } from '@/components/pwa/PWAInstallButton';

export function Footer() {
  const { locale, setLocale, appearance, updateAppearance, t } = useApp();

  return (
    <footer className="mt-auto border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <TyplayLogo />
            <p className="max-w-md text-sm text-[var(--text-muted)] leading-relaxed">
              {t.footer.description}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLocale(locale === 'fa' ? 'en' : 'fa')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--brand-orange)] cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.common.switchLang}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  updateAppearance({
                    theme: appearance.theme === 'light' ? 'dark' : 'light',
                  })
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--brand-orange)] cursor-pointer"
              >
                {appearance.theme === 'light' ? (
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {appearance.theme === 'light'
                    ? t.common.darkTheme
                    : t.common.lightTheme}
                </span>
              </button>
              <PWAInstallButton compact />
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              {t.footer.linksTitle}
            </h2>
            <ul className="space-y-2 text-sm text-[var(--text-muted)]">
              <li>
                <Link href="/test/" className="hover:text-[var(--brand-orange-text)]">
                  {t.nav.test}
                </Link>
              </li>
              <li>
                <Link href="/lessons/" className="hover:text-[var(--brand-orange-text)]">
                  {t.nav.lessons}
                </Link>
              </li>
              <li>
                <Link href="/texts/" className="hover:text-[var(--brand-orange-text)]">
                  {t.nav.texts}
                </Link>
              </li>
              <li>
                <Link href="/ai/" className="hover:text-[var(--brand-orange-text)]">
                  {t.nav.ai}
                </Link>
              </li>
              <li>
                <Link href="/profile/" className="hover:text-[var(--brand-orange-text)]">
                  {t.nav.profile}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              {t.footer.legalTitle}
            </h2>
            <ul className="space-y-2 text-sm text-[var(--text-muted)]">
              <li>
                <Link href="/about/" className="hover:text-[var(--brand-orange-text)]">
                  {t.staticPages.about.title}
                </Link>
              </li>
              <li>
                <Link href="/faq/" className="hover:text-[var(--brand-orange-text)]">
                  {t.staticPages.faq.title}
                </Link>
              </li>
              <li>
                <Link href="/privacy/" className="hover:text-[var(--brand-orange-text)]">
                  {t.staticPages.privacy.title}
                </Link>
              </li>
              <li>
                <Link href="/terms/" className="hover:text-[var(--brand-orange-text)]">
                  {t.staticPages.terms.title}
                </Link>
              </li>
              <li>
                <Link href="/contact/" className="hover:text-[var(--brand-orange-text)]">
                  {t.staticPages.contact.title}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-[var(--border)] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <p>{t.footer.copyright}</p>
          <p>Typlay · تایپلی</p>
        </div>
      </div>
    </footer>
  );
}
