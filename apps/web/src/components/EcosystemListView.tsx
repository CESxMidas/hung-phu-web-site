import Link from 'next/link';
import { Search, X } from 'lucide-react';
import type { Brand, Locale } from '@hungphu/shared';
import { WebBrandCard } from '@/src/components/WebBrandCard';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getEcosystemDetailPath, getEcosystemListPath } from '@/src/i18n/routes';
import { isEcosystemUpdating } from '@/src/lib/ecosystem-status';

interface EcosystemListViewProps {
  locale: Locale;
  brands: Brand[];
  unavailable: boolean;
  query: string;
}

export function EcosystemListView({
  locale,
  brands,
  unavailable,
  query,
}: EcosystemListViewProps) {
  const dict = getDictionary(locale).ecosystem;
  const listPath = getEcosystemListPath(locale);
  const normalizedQuery = query.trim().toLowerCase();

  const filteredBrands = normalizedQuery
    ? brands.filter((brand) =>
        [brand.nameVi, brand.nameEn, brand.descriptionVi, brand.descriptionEn].some((field) =>
          field.toLowerCase().includes(normalizedQuery)
        )
      )
    : brands;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-brand-primary sm:text-4xl">
            {dict.title}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-text-main/80 sm:text-base">
            {dict.subtitle}
          </p>
        </div>

        <form action={listPath} method="get" className="flex w-full items-center gap-2 lg:max-w-sm">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-main/50"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder={dict.searchPlaceholder}
              aria-label={dict.searchPlaceholder}
              className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface pl-10 pr-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            {dict.searchButton}
          </button>
        </form>
      </div>

      {query ? (
        <div className="mt-6 inline-flex flex-wrap items-center gap-2 rounded-full border border-brand-primary/20 bg-surface px-4 py-1.5 text-sm text-text-main">
          <span>
            {dict.filteringBy}: <strong className="font-semibold text-brand-primary">{query}</strong>
          </span>
          <Link
            href={listPath}
            className="inline-flex min-h-9 items-center gap-1 rounded-full bg-surface-soft px-2.5 text-xs font-medium text-brand-secondary hover:bg-brand-primary/10 hover:text-brand-primary"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{dict.clearFilter}</span>
          </Link>
        </div>
      ) : null}

      {unavailable ? (
        <div
          role="status"
          className="mt-8 rounded-2xl border border-brand-primary/15 bg-surface p-6 text-sm text-text-main/80"
        >
          {dict.apiUnavailableNotice}
        </div>
      ) : filteredBrands.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-brand-primary/15 bg-surface p-8 text-center text-sm text-text-main/80">
          {query ? dict.noSearchResults : dict.emptyNotice}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filteredBrands.map((brand, index) => {
            const name = locale === 'vi' ? brand.nameVi : brand.nameEn;
            const description = locale === 'vi' ? brand.descriptionVi : brand.descriptionEn;
            const href = getEcosystemDetailPath(locale, brand.slug);
            const isUpdating = isEcosystemUpdating(brand.slug, description);

            return (
              <WebBrandCard
                key={brand.id}
                name={name}
                description={description}
                imageUrl={brand.logoUrl}
                priority={index === 0}
                headingLevel="h2"
                statusBadge={isUpdating ? dict.updatingBadge : undefined}
                href={href}
                ctaLabel={dict.cardCta}
              />
            );
          })}
        </div>
      )}
    </main>
  );
}
