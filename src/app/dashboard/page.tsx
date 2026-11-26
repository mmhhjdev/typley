import React from 'react';
import type { Metadata } from 'next';
import { getCanonicalUrl } from '@/config/site';
import { DashboardClient } from '@/features/dashboard/DashboardClient';

export const metadata: Metadata = {
  title: 'داشبورد پیشرفت',
  description: 'تحلیل سرعت تایپ، تقویم شمسی فعالیت، پیشرفت درس‌ها و نشان‌ها در تایپلی.',
  alternates: {
    canonical: getCanonicalUrl('/dashboard/'),
  },
};

export default function DashboardPage() {
  return <DashboardClient />;
}
