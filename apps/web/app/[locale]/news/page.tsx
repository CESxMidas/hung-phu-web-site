import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { NewsListView } from '@/src/components/NewsListView';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getNewsListPath, isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicBrands, fetchPublicPosts } from '@/src/lib/api';

export const dynamic = 'force-dynamic';

interface EnNewsListPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; brandSlug?: string; page?: string }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: EnNewsListPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale !== 'en') {
    return {};
  }
  const resolvedSearch = await searchParams;
  const hasSearchQuery = Boolean(resolvedSearch.q?.trim());
  const dict = getDictionary('en').news;
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');

  return {
    title: dict.metaTitle,
    description: dict.metaDescription,
    robots: hasSearchQuery ? { index: false, follow: true } : undefined,
    alternates: {
      canonical: `${baseUrl}${getNewsListPath('en')}`,
      languages: {
        vi: `${baseUrl}${getNewsListPath('vi')}`,
        en: `${baseUrl}${getNewsListPath('en')}`,
      },
    },
  };
}

export default async function EnNewsListPage({ params, searchParams }: EnNewsListPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  if (locale === 'vi') {
    redirect(getNewsListPath('vi'));
  }

  const resolvedSearch = await searchParams;
  const activeQuery = resolvedSearch.q?.trim() ?? '';
  const activeBrandSlug = resolvedSearch.brandSlug?.trim() ?? '';
  const parsedPage = resolvedSearch.page ? Number.parseInt(resolvedSearch.page, 10) : 1;
  const requestedPage = Number.isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;

  const [postsResult, brandsResult] = await Promise.all([
    fetchPublicPosts({
      q: activeQuery || undefined,
      brandSlug: activeBrandSlug || undefined,
      page: requestedPage,
      pageSize: 9,
    }),
    fetchPublicBrands(),
  ]);

  return (
    <NewsListView
      locale="en"
      posts={postsResult.posts}
      brands={brandsResult.brands}
      total={postsResult.total}
      page={postsResult.page}
      totalPages={postsResult.totalPages}
      activeQuery={activeQuery}
      activeBrandSlug={activeBrandSlug}
      unavailable={postsResult.unavailable}
    />
  );
}
