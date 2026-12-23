import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { BrandDetailView } from '@/src/components/BrandDetailView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getEcosystemDetailPath, isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicBrandBySlug, fetchPublicBrands, fetchPublicPosts } from '@/src/lib/api';

export const dynamic = 'force-dynamic';

interface ViEcosystemPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: ViEcosystemPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale) || locale !== 'vi') {
    return {};
  }

  const brand = await fetchPublicBrandBySlug(slug);
  if (!brand) {
    return {};
  }

  const dict = getDictionary('vi');
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');
  const title = `${brand.nameVi} | ${dict.meta.brandTitleSuffix}`;
  const description =
    brand.descriptionVi.trim() || `${brand.nameVi} – ${dict.ecosystem.subtitle}`;

  return {
    title,
    description,
    alternates: {
      canonical: `${baseUrl}${getEcosystemDetailPath('vi', slug)}`,
      languages: {
        vi: `${baseUrl}${getEcosystemDetailPath('vi', slug)}`,
        en: `${baseUrl}${getEcosystemDetailPath('en', slug)}`,
      },
    },
    openGraph: {
      title,
      description,
      type: 'article',
      locale: 'vi_VN',
      images: [brand.logoUrl || '/images/hung-phu-building.jpg'],
    },
  };
}

export default async function ViEcosystemDetailPage({ params }: ViEcosystemPageProps) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'en') {
    redirect(getEcosystemDetailPath('en', slug));
  }

  const [brand, { brands }, { posts: relatedPosts }] = await Promise.all([
    fetchPublicBrandBySlug(slug),
    fetchPublicBrands(),
    fetchPublicPosts({ brandSlug: slug, limit: 3 }),
  ]);

  if (!brand) {
    notFound();
  }

  const otherBrands = brands.filter((item) => item.slug !== brand.slug);
  return (
    <BrandDetailView
      locale="vi"
      brand={brand}
      relatedPosts={relatedPosts}
      otherBrands={otherBrands}
    />
  );
}
