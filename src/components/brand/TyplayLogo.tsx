'use client';

import React from 'react';
import { useApp } from '@/components/providers/AppProvider';

/**
 * Placeholder logo component for Typlay (تایپلی).
 * Replace this SVG mark with your final brand artwork later.
 */
export function TyplayLogo({ className = '' }: { className?: string }) {
  const { locale } = useApp();
  const label = locale === 'en' ? 'Typlay' : 'تایپلی';

  return (
    <span
      className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none ${className}`}
    >
      <svg
        width="30"
        height="30"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="10" fill="#FF7A1A" />
        <rect
          x="6.5"
          y="8.5"
          width="23"
          height="19"
          rx="4"
          stroke="#FFFFFF"
          strokeWidth="2"
          fill="#FFFFFF"
          fillOpacity="0.14"
        />
        <path
          d="M12.5 14H23.5V16.6H19.4V23H16.6V16.6H12.5V14Z"
          fill="#FFFFFF"
        />
      </svg>
      <span className="font-display text-lg font-bold tracking-tight text-[var(--text)]">
        {label}
      </span>
    </span>
  );
}
