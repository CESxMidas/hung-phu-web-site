import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { NewsDetailView } from '@/src/components/NewsDetailView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getNewsDetailPath, isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicPostBySlug } from '@/src/lib/api';

export const dynamic = 'force-dynamic';

interface EnNewsDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: EnNewsDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale) || locale !== 'en') {
    return {};
  }

  const post = await fetchPublicPostBySlug(slug);
  if (!post) {
    return {};
  }

  const dict = getDictionary('en');
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');
  const title = `${post.titleEn} | ${dict.meta.brandTitleSuffix}`;
  const description = post.excerptEn || post.contentEn.slice(0, 160);

  return {
    title,
    description,
    alternates: {
      canonical: `${baseUrl}${getNewsDetailPath('en', slug)}`,
      languages: {
        vi: `${baseUrl}${getNewsDetailPath('vi', slug)}`,
        en: `${baseUrl}${getNewsDetailPath('en', slug)}`,
      },
    },
    openGraph: {
      title,
      description,
      type: 'article',
      locale: 'en_US',
      images: [post.thumbnailUrl || '/images/hung-phu-urban.webp'],
    },
  };
}

export default async function EnNewsDetailPage({ params }: EnNewsDetailPageProps) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'vi') {
    redirect(getNewsDetailPath('vi', slug));
  }

  const post = await fetchPublicPostBySlug(slug);
  if (!post) {
    notFound();
  }

  return <NewsDetailView locale="en" post={post} />;
}
