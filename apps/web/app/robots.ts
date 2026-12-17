import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/src/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/maintenance'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
