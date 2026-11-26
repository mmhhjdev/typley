import React from 'react';
import type { Metadata } from 'next';
import { getCanonicalUrl } from '@/config/site';
import { AuthFormClient } from '@/features/auth/AuthFormClient';

export const metadata: Metadata = {
  title: 'ثبت‌نام در تایپلی',
  description: 'ایجاد حساب کاربری برای ذخیره آمار سرعت تایپ و پیشرفت درس‌ها.',
  alternates: { canonical: getCanonicalUrl('/signup/') },
};

export default function SignupPage() {
  return <AuthFormClient mode="signup" />;
}
