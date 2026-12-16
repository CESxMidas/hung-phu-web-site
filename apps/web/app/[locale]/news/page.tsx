import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { NewsListView } from '@/src/components/NewsListView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getNewsListPath, isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicPosts } from '@/src/lib/api';

export const dynamic = 'force-dynamic';

interface EnNewsListPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: EnNewsListPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale !== 'en') {
    return {};
  }
  const dict = getDictionary('en').news;
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');

  return {
    title: dict.metaTitle,
    description: dict.metaDescription,
    alternates: {
      canonical: `${baseUrl}${getNewsListPath('en')}`,
      languages: {
        vi: `${baseUrl}${getNewsListPath('vi')}`,
        en: `${baseUrl}${getNewsListPath('en')}`,
      },
    },
  };
}

export default async function EnNewsListPage({ params }: EnNewsListPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'vi') {
    redirect(getNewsListPath('vi'));
  }

  const { posts, unavailable } = await fetchPublicPosts();
  return <NewsListView locale="en" posts={posts} unavailable={unavailable} />;
}
