import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { CareersPageView } from '@/src/components/CareersPageView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getCareersPath, isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicJobs } from '@/src/lib/api';

export const dynamic = 'force-dynamic';

interface EnCareersPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: EnCareersPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale !== 'en') {
    return {};
  }
  const dict = getDictionary('en').careers;
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');

  return {
    title: dict.metaTitle,
    description: dict.metaDescription,
    alternates: {
      canonical: `${baseUrl}${getCareersPath('en')}`,
      languages: {
        vi: `${baseUrl}${getCareersPath('vi')}`,
        en: `${baseUrl}${getCareersPath('en')}`,
      },
    },
    openGraph: {
      title: dict.metaTitle,
      description: dict.metaDescription,
      type: 'website',
      locale: 'en_US',
    },
  };
}

export default async function EnCareersPage({ params }: EnCareersPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'vi') {
    redirect(getCareersPath('vi'));
  }

  const result = await fetchPublicJobs();
  return <CareersPageView locale="en" jobs={result.jobs} unavailable={result.unavailable} />;
}
