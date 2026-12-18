import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { AboutPageView } from '@/src/components/AboutPageView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getAboutPath, isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicAbout, fetchPublicBrands, fetchPublicSettings } from '@/src/lib/api';

export const dynamic = 'force-dynamic';

interface ViAboutPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ViAboutPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale !== 'vi') {
    return {};
  }
  const dict = getDictionary('vi').about;
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');

  return {
    title: dict.metaTitle,
    description: dict.metaDescription,
    alternates: {
      canonical: `${baseUrl}${getAboutPath('vi')}`,
      languages: {
        vi: `${baseUrl}${getAboutPath('vi')}`,
        en: `${baseUrl}${getAboutPath('en')}`,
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

export default async function ViAboutPage({ params }: ViAboutPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'en') {
    redirect(getAboutPath('en'));
  }

  const [about, brandsResult, settings] = await Promise.all([
    fetchPublicAbout(),
    fetchPublicBrands(),
    fetchPublicSettings(),
  ]);

  return (
    <AboutPageView
      locale="vi"
      about={about}
      brands={brandsResult.brands}
      settings={settings}
    />
  );
}
