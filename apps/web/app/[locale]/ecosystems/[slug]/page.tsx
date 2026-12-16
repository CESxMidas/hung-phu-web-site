import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { BrandDetailView } from '@/src/components/BrandDetailView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getEcosystemDetailPath, isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicBrandBySlug, fetchPublicBrands } from '@/src/lib/api';

interface EnEcosystemPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: EnEcosystemPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale) || locale !== 'en') {
    return {};
  }

  const brand = await fetchPublicBrandBySlug(slug);
  if (!brand) {
    return {};
  }

  const dict = getDictionary('en');
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');
  const title = `${brand.nameEn} | ${dict.meta.brandTitleSuffix}`;

  return {
    title,
    description: brand.descriptionEn,
    alternates: {
      canonical: `${baseUrl}${getEcosystemDetailPath('en', slug)}`,
      languages: {
        vi: `${baseUrl}${getEcosystemDetailPath('vi', slug)}`,
        en: `${baseUrl}${getEcosystemDetailPath('en', slug)}`,
      },
    },
    openGraph: {
      title,
      description: brand.descriptionEn,
      type: 'article',
      locale: 'en_US',
      images: [brand.logoUrl || '/images/hung-phu-building.jpg'],
    },
  };
}

export default async function EnEcosystemDetailPage({ params }: EnEcosystemPageProps) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'vi') {
    redirect(getEcosystemDetailPath('vi', slug));
  }

  const [brand, { brands }] = await Promise.all([
    fetchPublicBrandBySlug(slug),
    fetchPublicBrands(),
  ]);

  if (!brand) {
    notFound();
  }

  const otherBrands = brands.filter((item) => item.slug !== brand.slug);
  return <BrandDetailView locale="en" brand={brand} otherBrands={otherBrands} />;
}
