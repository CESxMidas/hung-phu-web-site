import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { NewsListView } from '@/src/components/NewsListView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getNewsListPath, isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicPosts } from '@/src/lib/api';

export const dynamic = 'force-dynamic';

interface ViNewsListPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ViNewsListPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale !== 'vi') {
    return {};
  }
  const dict = getDictionary('vi').news;
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');

  return {
    title: dict.metaTitle,
    description: dict.metaDescription,
    alternates: {
      canonical: `${baseUrl}${getNewsListPath('vi')}`,
      languages: {
        vi: `${baseUrl}${getNewsListPath('vi')}`,
        en: `${baseUrl}${getNewsListPath('en')}`,
      },
    },
  };
}

export default async function ViNewsListPage({ params }: ViNewsListPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'en') {
    redirect(getNewsListPath('en'));
  }

  const { posts, unavailable } = await fetchPublicPosts();
  return <NewsListView locale="vi" posts={posts} unavailable={unavailable} />;
}
