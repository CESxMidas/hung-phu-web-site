import Link from 'next/link';
import { ArrowRight, Calendar } from 'lucide-react';
import type { Locale, PostWithRelations } from '@hungphu/shared';
import { SafeBrandImage } from '@/src/components/SafeBrandImage';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getNewsDetailPath } from '@/src/i18n/routes';

interface NewsListViewProps {
  locale: Locale;
  posts: PostWithRelations[];
  unavailable: boolean;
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

export function NewsListView({ locale, posts, unavailable }: NewsListViewProps) {
  const dict = getDictionary(locale).news;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-brand-primary sm:text-4xl">
          {dict.title}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-text-main/80 sm:text-base">
          {dict.subtitle}
        </p>
      </div>

      {unavailable ? (
        <div
          role="status"
          className="mt-8 rounded-2xl border border-brand-primary/15 bg-surface p-6 text-sm text-text-main/80"
        >
          {dict.unavailableNotice}
        </div>
      ) : posts.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-brand-primary/15 bg-surface p-8 text-center text-sm text-text-main/80">
          {dict.emptyNotice}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => {
            const title = locale === 'vi' ? post.titleVi : post.titleEn;
            const excerpt =
              (locale === 'vi' ? post.excerptVi : post.excerptEn) ||
              (locale === 'vi' ? post.contentVi : post.contentEn);
            const category = post.brand
              ? locale === 'vi'
                ? post.brand.nameVi
                : post.brand.nameEn
              : dict.generalCategory;
            const dateLabel = formatPublishedDate(post.publishedAt ?? post.createdAt, locale);

            return (
              <article
                key={post.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-brand-primary/12 bg-surface shadow-sm transition-shadow hover:shadow-md"
              >
                <Link
                  href={getNewsDetailPath(locale, post.slug)}
                  className="relative aspect-video w-full overflow-hidden bg-surface-soft"
                >
                  <SafeBrandImage
                    src={post.thumbnailUrl}
                    fallbackSrc={FALLBACK_COVER}
                    alt={title}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </Link>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-text-main/70">
                    <span className="rounded-full bg-surface-soft px-2.5 py-0.5 font-semibold text-brand-primary">
                      {category}
                    </span>
                    {dateLabel ? (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{dateLabel}</span>
                      </span>
                    ) : null}
                  </div>

                  <h2 className="mt-3 line-clamp-2 text-lg font-bold leading-snug text-brand-primary">
                    <Link
                      href={getNewsDetailPath(locale, post.slug)}
                      className="hover:underline"
                    >
                      {title}
                    </Link>
                  </h2>

                  <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-text-main/80">
                    {excerpt}
                  </p>

                  <div className="mt-4 pt-2">
                    <Link
                      href={getNewsDetailPath(locale, post.slug)}
                      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-secondary hover:text-brand-primary"
                    >
                      <span>{dict.readMore}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
