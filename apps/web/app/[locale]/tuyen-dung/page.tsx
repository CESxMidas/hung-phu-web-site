import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { CareersPageView } from '@/src/components/CareersPageView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getCareersPath, isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicJobs } from '@/src/lib/api';

export const dynamic = 'force-dynamic';

interface ViCareersPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ViCareersPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale !== 'vi') {
    return {};
  }
  const dict = getDictionary('vi').careers;
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');

  return {
    title: dict.metaTitle,
    description: dict.metaDescription,
    alternates: {
      canonical: `${baseUrl}${getCareersPath('vi')}`,
      languages: {
        vi: `${baseUrl}${getCareersPath('vi')}`,
        en: `${baseUrl}${getCareersPath('en')}`,
      },
    },
    openGraph: {
      title: dict.metaTitle,
      description: dict.metaDescription,
      type: 'website',
      locale: 'vi_VN',
    },
  };
}

export default async function ViCareersPage({ params }: ViCareersPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'en') {
    redirect(getCareersPath('en'));
  }

  const result = await fetchPublicJobs();
  return <CareersPageView locale="vi" jobs={result.jobs} unavailable={result.unavailable} />;
}
