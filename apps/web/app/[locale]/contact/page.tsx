import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { ContactFormView } from '@/src/components/ContactFormView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getContactPath, isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicSettings } from '@/src/lib/api';

export const dynamic = 'force-dynamic';

interface EnContactPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: EnContactPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale !== 'en') {
    return {};
  }
  const dict = getDictionary('en').contact;
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');

  return {
    title: dict.metaTitle,
    description: dict.metaDescription,
    alternates: {
      canonical: `${baseUrl}${getContactPath('en')}`,
      languages: {
        vi: `${baseUrl}${getContactPath('vi')}`,
        en: `${baseUrl}${getContactPath('en')}`,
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

export default async function EnContactPage({ params }: EnContactPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'vi') {
    redirect(getContactPath('vi'));
  }

  const settings = await fetchPublicSettings();
  return <ContactFormView locale="en" settings={settings} />;
}
