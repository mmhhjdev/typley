import React from 'react';
import type { Metadata } from 'next';
import { getCanonicalUrl } from '@/config/site';
import { ProfileClient } from '@/features/profile/ProfileClient';

export const metadata: Metadata = {
  title: 'پروفایل و تنظیمات',
  description: 'تنظیمات تایپ، امنیت حساب، احراز هویت دومرحله‌ای و مدیریت داده‌ها.',
  alternates: { canonical: getCanonicalUrl('/profile/') },
};

export default function ProfilePage() {
  return <ProfileClient />;
}
