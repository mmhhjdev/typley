'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { TyplayLogo } from '@/components/brand/TyplayLogo';
import { Button } from '@/components/ui/button';

export function Navbar() {
  const { t, user } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '/test/', label: t.nav.test },
    { href: '/lessons/', label: t.nav.lessons },
    { href: '/games/', label: t.nav.games },
    { href: '/race/', label: t.nav.race },
    { href: '/leaderboard/', label: t.nav.leaderboard },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 h-16">
        {/* Zone 1: Brand */}
        <Link href="/" className="focus-visible:outline-none">
          <TyplayLogo />
        </Link>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--text-muted)]"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 hover:text-[var(--brand-orange-text)] transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Zone 3: 1 primary action (Desktop) + mobile drawer trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:block">
            <Button asChild size="sm">
              <Link href={user ? '/dashboard/' : '/login/'}>
                {user ? t.nav.dashboard : t.nav.login}
              </Link>
            </Button>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] cursor-pointer"
            aria-label={mobileOpen ? t.common.close : 'Menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 space-y-1"
        >
          {[
            ...navLinks,
            { href: '/texts/', label: t.nav.texts },
            { href: '/ai/', label: t.nav.ai },
            { href: '/dashboard/', label: t.nav.dashboard },
            { href: '/profile/', label: t.nav.profile },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block rounded-[10px] px-3 py-2.5 text-sm font-medium text-[var(--text)] hover:bg-[var(--brand-orange-soft)] hover:text-[var(--brand-orange-text)]"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2">
            <Button asChild className="w-full">
              <Link
                href={user ? '/dashboard/' : '/login/'}
                onClick={() => setMobileOpen(false)}
              >
                {user ? t.nav.dashboard : t.nav.login}
              </Link>
            </Button>
          </div>
        </nav>
      )}
    </header>
  );
}
