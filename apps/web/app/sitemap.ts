import type { MetadataRoute } from 'next';
import {
  getAboutPath,
  getCareersPath,
  getContactPath,
  getEcosystemDetailPath,
  getEcosystemListPath,
  getHomePath,
  getNewsDetailPath,
  getNewsListPath,
  getPrivacyPath,
} from '@/src/i18n/routes';
import { fetchPublicBrands, fetchPublicPosts } from '@/src/lib/api';
import { getSiteUrl } from '@/src/lib/seo';

export const dynamic = 'force-dynamic';

interface LocalizedPairConfig {
  viPath: string;
  enPath: string;
  lastModified?: Date;
  changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  priority: number;
}

function buildLocalizedEntries(
  siteUrl: string,
  config: LocalizedPairConfig
): MetadataRoute.Sitemap {
  const viUrl = `${siteUrl}${config.viPath}`;
  const enUrl = `${siteUrl}${config.enPath}`;
  const languages = {
    vi: viUrl,
    en: enUrl,
  };

  return [
    {
      url: viUrl,
      lastModified: config.lastModified,
      changeFrequency: config.changeFrequency,
      priority: config.priority,
      alternates: { languages },
    },
    {
      url: enUrl,
      lastModified: config.lastModified,
      changeFrequency: config.changeFrequency,
      priority: config.priority,
      alternates: { languages },
    },
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const entries: MetadataRoute.Sitemap = [];

  const staticPairs: LocalizedPairConfig[] = [
    {
      viPath: getHomePath('vi'),
      enPath: getHomePath('en'),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      viPath: getAboutPath('vi'),
      enPath: getAboutPath('en'),
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      viPath: getEcosystemListPath('vi'),
      enPath: getEcosystemListPath('en'),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      viPath: getNewsListPath('vi'),
      enPath: getNewsListPath('en'),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      viPath: getCareersPath('vi'),
      enPath: getCareersPath('en'),
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      viPath: getContactPath('vi'),
      enPath: getContactPath('en'),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      viPath: getPrivacyPath('vi'),
      enPath: getPrivacyPath('en'),
      changeFrequency: 'yearly',
      priority: 0.4,
    },
  ];

  for (const pair of staticPairs) {
    entries.push(...buildLocalizedEntries(siteUrl, pair));
  }

  const [brandsResult, firstPostsPage] = await Promise.all([
    fetchPublicBrands(),
    fetchPublicPosts({ page: 1, pageSize: 50 }),
  ]);

  for (const brand of brandsResult.brands) {
    const updatedAt = brand.scheduledAt ? new Date(brand.scheduledAt) : new Date();
    entries.push(
      ...buildLocalizedEntries(siteUrl, {
        viPath: getEcosystemDetailPath('vi', brand.slug),
        enPath: getEcosystemDetailPath('en', brand.slug),
        lastModified: Number.isNaN(updatedAt.getTime()) ? new Date() : updatedAt,
        changeFrequency: 'weekly',
        priority: 0.8,
      })
    );
  }

  const allPosts = [...firstPostsPage.posts];
  if (!firstPostsPage.unavailable && firstPostsPage.totalPages > 1) {
    const maxPages = Math.min(firstPostsPage.totalPages, 20);
    for (let page = 2; page <= maxPages; page += 1) {
      const nextPage = await fetchPublicPosts({ page, pageSize: 50 });
      if (nextPage.unavailable || nextPage.posts.length === 0) {
        break;
      }
      allPosts.push(...nextPage.posts);
    }
  }

  for (const post of allPosts) {
    const rawDate = post.updatedAt ?? post.publishedAt ?? post.createdAt;
    const updatedAt = rawDate ? new Date(rawDate) : new Date();
    entries.push(
      ...buildLocalizedEntries(siteUrl, {
        viPath: getNewsDetailPath('vi', post.slug),
        enPath: getNewsDetailPath('en', post.slug),
        lastModified: Number.isNaN(updatedAt.getTime()) ? new Date() : updatedAt,
        changeFrequency: 'weekly',
        priority: 0.7,
      })
    );
  }

  return entries;
}
