import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { EcosystemListView } from '@/src/components/EcosystemListView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getEcosystemListPath, isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicBrands } from '@/src/lib/api';

export const dynamic = 'force-dynamic';

interface ViEcosystemListPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}

export async function generateMetadata({ params }: ViEcosystemListPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale !== 'vi') {
    return {};
  }

  const dict = getDictionary('vi').ecosystem;
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');

  return {
    title: dict.metaTitle,
    description: dict.metaDescription,
    alternates: {
      canonical: `${baseUrl}${getEcosystemListPath('vi')}`,
      languages: {
        vi: `${baseUrl}${getEcosystemListPath('vi')}`,
        en: `${baseUrl}${getEcosystemListPath('en')}`,
      },
    },
    openGraph: {
      title: dict.metaTitle,
      description: dict.metaDescription,
      type: 'website',
      locale: 'vi_VN',
      images: ['/images/hung-phu-building.jpg'],
    },
  };
}

export default async function ViEcosystemListPage({
  params,
  searchParams,
}: ViEcosystemListPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'en') {
    redirect(getEcosystemListPath('en'));
  }

  const resolvedSearch = await searchParams;
  const query = resolvedSearch.q?.trim() ?? '';
  const { brands, unavailable } = await fetchPublicBrands();

  return (
    <EcosystemListView locale="vi" brands={brands} unavailable={unavailable} query={query} />
  );
}
