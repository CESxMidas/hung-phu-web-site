import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { PrivacyPolicyView } from '@/src/components/PrivacyPolicyView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getPrivacyPath, isSupportedLocale } from '@/src/i18n/routes';

interface EnPrivacyPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: EnPrivacyPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale !== 'en') {
    return {};
  }
  const dict = getDictionary('en').privacy;
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');

  return {
    title: dict.metaTitle,
    description: dict.metaDescription,
    alternates: {
      canonical: `${baseUrl}${getPrivacyPath('en')}`,
      languages: {
        vi: `${baseUrl}${getPrivacyPath('vi')}`,
        en: `${baseUrl}${getPrivacyPath('en')}`,
      },
    },
  };
}

export default async function EnPrivacyPolicyPage({ params }: EnPrivacyPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'vi') {
    redirect(getPrivacyPath('vi'));
  }
  return <PrivacyPolicyView locale="en" />;
}
