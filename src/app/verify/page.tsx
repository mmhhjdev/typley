import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getCanonicalUrl } from '@/config/site';
import { VerifyOtpClient } from '@/features/auth/VerifyOtpClient';

export const metadata: Metadata = {
  title: 'تأیید کد یک‌بارمصرف',
  description: 'وارد کردن کد ۶ رقمی ارسال‌شده به ایمیل.',
  alternates: { canonical: getCanonicalUrl('/verify/') },
};

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-12 text-center text-sm text-[var(--text-muted)]">
          در حال بارگذاری...
        </div>
      }
    >
      <VerifyOtpClient />
    </Suspense>
  );
}
