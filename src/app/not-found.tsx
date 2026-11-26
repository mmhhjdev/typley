'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/components/providers/AppProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export default function NotFoundPage() {
  const { t } = useApp();

  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <Card className="rounded-[20px] text-center">
        <CardContent className="p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">
            {t.staticPages.notFound.title}
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            {t.staticPages.notFound.description}
          </p>
          <Button asChild>
            <Link href="/">{t.staticPages.notFound.backHome}</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
