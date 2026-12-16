import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { NewsDetailView } from '@/src/components/NewsDetailView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getNewsDetailPath, isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicPostBySlug } from '@/src/lib/api';

export const dynamic = 'force-dynamic';

interface ViNewsDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: ViNewsDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale) || locale !== 'vi') {
    return {};
  }

  const post = await fetchPublicPostBySlug(slug);
  if (!post) {
    return {};
  }

  const dict = getDictionary('vi');
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');
  const title = `${post.titleVi} | ${dict.meta.brandTitleSuffix}`;
  const description = post.excerptVi || post.contentVi.slice(0, 160);

  return {
    title,
    description,
    alternates: {
      canonical: `${baseUrl}${getNewsDetailPath('vi', slug)}`,
      languages: {
        vi: `${baseUrl}${getNewsDetailPath('vi', slug)}`,
        en: `${baseUrl}${getNewsDetailPath('en', slug)}`,
      },
    },
    openGraph: {
      title,
      description,
      type: 'article',
      locale: 'vi_VN',
      images: [post.thumbnailUrl || '/images/hung-phu-urban.webp'],
    },
  };
}

export default async function ViNewsDetailPage({ params }: ViNewsDetailPageProps) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'en') {
    redirect(getNewsDetailPath('en', slug));
  }

  const post = await fetchPublicPostBySlug(slug);
  if (!post) {
    notFound();
  }

  return <NewsDetailView locale="vi" post={post} />;
}
