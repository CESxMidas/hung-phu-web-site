import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { ContactFormView } from '@/src/components/ContactFormView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getContactPath, isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicSettings } from '@/src/lib/api';

export const dynamic = 'force-dynamic';

interface ViContactPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ViContactPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale !== 'vi') {
    return {};
  }
  const dict = getDictionary('vi').contact;
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');

  return {
    title: dict.metaTitle,
    description: dict.metaDescription,
    alternates: {
      canonical: `${baseUrl}${getContactPath('vi')}`,
      languages: {
        vi: `${baseUrl}${getContactPath('vi')}`,
        en: `${baseUrl}${getContactPath('en')}`,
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

export default async function ViContactPage({ params }: ViContactPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'en') {
    redirect(getContactPath('en'));
  }

  const settings = await fetchPublicSettings();
  return <ContactFormView locale="vi" settings={settings} />;
}
