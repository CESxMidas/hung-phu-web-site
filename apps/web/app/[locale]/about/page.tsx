import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { AboutPageView } from '@/src/components/AboutPageView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getAboutPath, isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicAbout, fetchPublicBrands, fetchPublicSettings } from '@/src/lib/api';

export const dynamic = 'force-dynamic';

interface EnAboutPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: EnAboutPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale !== 'en') {
    return {};
  }
  const dict = getDictionary('en').about;
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');

  return {
    title: dict.metaTitle,
    description: dict.metaDescription,
    alternates: {
      canonical: `${baseUrl}${getAboutPath('en')}`,
      languages: {
        vi: `${baseUrl}${getAboutPath('vi')}`,
        en: `${baseUrl}${getAboutPath('en')}`,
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

export default async function EnAboutPage({ params }: EnAboutPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'vi') {
    redirect(getAboutPath('vi'));
  }

  const [about, brandsResult, settings] = await Promise.all([
    fetchPublicAbout(),
    fetchPublicBrands(),
    fetchPublicSettings(),
  ]);

  return (
    <AboutPageView
      locale="en"
      about={about}
      brands={brandsResult.brands}
      settings={settings}
    />
  );
}
