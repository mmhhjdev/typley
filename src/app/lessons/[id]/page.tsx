import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { siteConfig, getCanonicalUrl } from '@/config/site';
import { loadAllLessons, loadLessonById } from '@/features/lessons/loader';
import { LessonDetailClient } from '@/features/lessons/LessonDetailClient';
import { JsonLd } from '@/components/seo/JsonLd';

export function generateStaticParams() {
  return loadAllLessons().map((lesson) => ({
    id: String(lesson.id),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const lesson = loadLessonById(Number(id));
  if (!lesson) {
    return { title: 'درس یافت نشد' };
  }
  return {
    title: `درس ${lesson.id}: ${lesson.title}`,
    description: lesson.explanation,
    alternates: {
      canonical: getCanonicalUrl(`/lessons/${lesson.id}/`),
    },
  };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lesson = loadLessonById(Number(id));
  if (!lesson) {
    notFound();
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: siteConfig.brand.fa,
        item: siteConfig.url,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'درس‌ها',
        item: getCanonicalUrl('/lessons/'),
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: `درس ${lesson.id}`,
        item: getCanonicalUrl(`/lessons/${lesson.id}/`),
      },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <LessonDetailClient lesson={lesson} />
    </>
  );
}
