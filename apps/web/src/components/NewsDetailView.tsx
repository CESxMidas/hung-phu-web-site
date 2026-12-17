import Link from 'next/link';
import { ArrowLeft, Calendar, User } from 'lucide-react';
import {
  type Locale,
  type PostWithRelations,
  SITE_PLACEHOLDER_CONFIG,
} from '@hungphu/shared';
import { SafeBrandImage } from '@/src/components/SafeBrandImage';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getEcosystemDetailPath, getNewsListPath } from '@/src/i18n/routes';
import { getSiteUrl, JsonLd } from '@/src/lib/seo';

interface NewsDetailViewProps {
  locale: Locale;
  post: PostWithRelations;
}

const FALLBACK_COVER = '/images/hung-phu-urban.webp';

function formatPublishedDate(iso: string | null, locale: Locale): string {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function NewsDetailView({ locale, post }: NewsDetailViewProps) {
  const dict = getDictionary(locale).news;
  const title = locale === 'vi' ? post.titleVi : post.titleEn;
  const excerpt = locale === 'vi' ? post.excerptVi : post.excerptEn;
  const content = locale === 'vi' ? post.contentVi : post.contentEn;
  const dateLabel = formatPublishedDate(post.publishedAt ?? post.createdAt, locale);
  const siteUrl = getSiteUrl();
  const companyName =
    locale === 'vi'
      ? SITE_PLACEHOLDER_CONFIG.companyNameVi
      : SITE_PLACEHOLDER_CONFIG.companyNameEn;
  const rawImage = post.thumbnailUrl?.trim() || FALLBACK_COVER;
  const imageUrl = rawImage.startsWith('http') ? rawImage : `${siteUrl}${rawImage}`;

  const articleJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description: (excerpt || content.slice(0, 160)).trim(),
    image: [imageUrl],
    datePublished: post.publishedAt ?? post.createdAt,
    dateModified: post.updatedAt ?? post.publishedAt ?? post.createdAt,
    author: post.author
      ? {
          '@type': 'Person',
          name: post.author.fullName,
        }
      : {
          '@type': 'Organization',
          name: companyName,
        },
    publisher: {
      '@type': 'Organization',
      name: companyName,
      logo: {
        '@type': 'ImageObject',
        url: `${siteUrl}/images/hung-phu-logo.webp`,
      },
    },
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <JsonLd data={articleJsonLd} />
      <Link
        href={getNewsListPath(locale)}
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-brand-secondary hover:text-brand-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{dict.backToNews}</span>
      </Link>

      <article className="mt-5 overflow-hidden rounded-2xl border border-brand-primary/12 bg-surface shadow-sm">
        <div className="relative aspect-video w-full bg-surface-soft">
          <SafeBrandImage
            src={post.thumbnailUrl}
            fallbackSrc={FALLBACK_COVER}
            alt={title}
            priority
            sizes="(max-width: 1024px) 100vw, 896px"
            className="object-cover"
          />
        </div>

        <div className="p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center gap-3 text-xs text-text-main/70">
            {post.brand ? (
              <Link
                href={getEcosystemDetailPath(locale, post.brand.slug)}
                className="rounded-full bg-brand-primary/10 px-3 py-1 font-semibold text-brand-primary hover:bg-brand-primary/15"
              >
                {locale === 'vi' ? post.brand.nameVi : post.brand.nameEn}
              </Link>
            ) : null}

            {dateLabel ? (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dateLabel}</span>
              </span>
            ) : null}

            {post.author ? (
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{post.author.fullName}</span>
              </span>
            ) : null}
          </div>

          <h1 className="mt-4 break-words text-2xl font-bold leading-tight tracking-tight text-brand-primary sm:text-3xl">
            {title}
          </h1>

          {excerpt ? (
            <p className="mt-4 break-words border-l-4 border-brand-accent pl-4 text-base font-medium leading-relaxed text-text-main/85">
              {excerpt}
            </p>
          ) : null}

          <div className="mt-6 whitespace-pre-line break-words text-sm leading-relaxed text-text-main/90 sm:text-base">
            {content}
          </div>
        </div>
      </article>
    </main>
  );
}
