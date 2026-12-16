import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { PrivacyPolicyView } from '@/src/components/PrivacyPolicyView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getPrivacyPath, isSupportedLocale } from '@/src/i18n/routes';

interface ViPrivacyPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ViPrivacyPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale !== 'vi') {
    return {};
  }
  const dict = getDictionary('vi').privacy;
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');

  return {
    title: dict.metaTitle,
    description: dict.metaDescription,
    alternates: {
      canonical: `${baseUrl}${getPrivacyPath('vi')}`,
      languages: {
        vi: `${baseUrl}${getPrivacyPath('vi')}`,
        en: `${baseUrl}${getPrivacyPath('en')}`,
      },
    },
  };
}

export default async function ViPrivacyPolicyPage({ params }: ViPrivacyPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'en') {
    redirect(getPrivacyPath('en'));
  }
  return <PrivacyPolicyView locale="vi" />;
}
