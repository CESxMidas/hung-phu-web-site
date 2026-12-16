import Link from 'next/link';
import { ArrowRight, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { Suspense } from 'react';
import type { Brand, Locale, PostWithRelations } from '@hungphu/shared';
import { NewsFilterBar } from '@/src/components/NewsFilterBar';
import { SafeBrandImage } from '@/src/components/SafeBrandImage';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getNewsDetailPath, getNewsListPath } from '@/src/i18n/routes';

interface NewsListViewProps {
  locale: Locale;
  posts: PostWithRelations[];
  brands: Brand[];
  total: number;
  page: number;
  totalPages: number;
  activeQuery: string;
  activeBrandSlug: string;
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

function buildPageHref(
  locale: Locale,
  targetPage: number,
  q: string,
  brandSlug: string
): string {
  const basePath = getNewsListPath(locale);
  const params = new URLSearchParams();
  if (q) {
    params.set('q', q);
  }
  if (brandSlug) {
    params.set('brandSlug', brandSlug);
  }
  if (targetPage > 1) {
    params.set('page', String(targetPage));
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function NewsListView({
  locale,
  posts,
  brands,
  total,
  page,
  totalPages,
  activeQuery,
  activeBrandSlug,
  unavailable,
}: NewsListViewProps) {
  const dict = getDictionary(locale).news;
  const hasFilters = Boolean(activeQuery || activeBrandSlug);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-brand-primary sm:text-4xl">
            {dict.title}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-text-main/80 sm:text-base">
            {dict.subtitle}
          </p>
        </div>

        {!unavailable ? (
          <p className="text-xs font-semibold text-text-main/70">
            {total} {dict.resultsSummaryUnit}
          </p>
        ) : null}
      </div>

      <Suspense
        fallback={
          <div className="mt-8 h-24 animate-pulse rounded-2xl border border-brand-primary/10 bg-surface-soft" />
        }
      >
        <NewsFilterBar
          key={`${activeQuery}::${activeBrandSlug}`}
          locale={locale}
          brands={brands}
          activeQuery={activeQuery}
          activeBrandSlug={activeBrandSlug}
        />
      </Suspense>

      {unavailable ? (
        <div
          role="status"
          className="mt-8 rounded-2xl border border-brand-primary/15 bg-surface p-6 text-sm text-text-main/80"
        >
          {dict.unavailableNotice}
        </div>
      ) : posts.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-brand-primary/15 bg-surface p-8 text-center">
          <p className="text-sm text-text-main/80">
            {hasFilters ? dict.emptySearchNotice : dict.emptyNotice}
          </p>
          {hasFilters ? (
            <Link
              href={getNewsListPath(locale)}
              className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-brand-primary px-5 text-xs font-semibold text-white hover:bg-brand-primary/90"
            >
              {dict.clearFilters}
            </Link>
          ) : null}
        </div>
      ) : (
        <>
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
                      <Link href={getNewsDetailPath(locale, post.slug)} className="hover:underline">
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

          {totalPages > 1 ? (
            <nav
              aria-label={dict.pageLabel}
              className="mt-10 flex flex-wrap items-center justify-center gap-2"
            >
              {page > 1 ? (
                <Link
                  href={buildPageHref(locale, page - 1, activeQuery, activeBrandSlug)}
                  className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-xs font-semibold text-brand-primary transition-colors hover:bg-surface-soft"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{dict.prevPage}</span>
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-brand-primary/10 bg-surface-soft/50 px-3.5 text-xs font-semibold text-text-main/40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{dict.prevPage}</span>
                </span>
              )}

              {Array.from({ length: totalPages }).map((_, idx) => {
                const pageNum = idx + 1;
                const isCurrent = pageNum === page;
                return (
                  <Link
                    key={pageNum}
                    href={buildPageHref(locale, pageNum, activeQuery, activeBrandSlug)}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl px-3 text-xs font-semibold transition-colors ${
                      isCurrent
                        ? 'bg-brand-primary text-white shadow-sm'
                        : 'border border-brand-primary/15 bg-surface text-text-main hover:bg-surface-soft'
                    }`}
                  >
                    {pageNum}
                  </Link>
                );
              })}

              {page < totalPages ? (
                <Link
                  href={buildPageHref(locale, page + 1, activeQuery, activeBrandSlug)}
                  className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-xs font-semibold text-brand-primary transition-colors hover:bg-surface-soft"
                >
                  <span>{dict.nextPage}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-brand-primary/10 bg-surface-soft/50 px-3.5 text-xs font-semibold text-text-main/40"
                >
                  <span>{dict.nextPage}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </span>
              )}
            </nav>
          ) : null}
        </>
      )}
    </main>
  );
}
