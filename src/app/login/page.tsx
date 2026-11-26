import React from 'react';
import type { Metadata } from 'next';
import { getCanonicalUrl } from '@/config/site';
import { AuthFormClient } from '@/features/auth/AuthFormClient';

export const metadata: Metadata = {
  title: 'ورود به تایپلی',
  description: 'ورود با کد ایمیلی ۶ رقمی، رمز عبور یا حساب گوگل.',
  alternates: { canonical: getCanonicalUrl('/login/') },
};

export default function LoginPage() {
  return <AuthFormClient mode="login" />;
}
