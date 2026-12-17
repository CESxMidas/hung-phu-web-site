'use client';

import { Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import type { Brand, Locale } from '@hungphu/shared';
import { getDictionary } from '@/src/i18n/dictionaries';

interface NewsFilterBarProps {
  locale: Locale;
  brands: Brand[];
  activeQuery: string;
  activeBrandSlug: string;
}

export function NewsFilterBar({
  locale,
  brands,
  activeQuery,
  activeBrandSlug,
}: NewsFilterBarProps) {
  const dict = getDictionary(locale).news;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [queryInput, setQueryInput] = useState(activeQuery);
  const [prevActiveQuery, setPrevActiveQuery] = useState(activeQuery);
  const lastPushedRef = useRef(activeQuery);

  if (activeQuery !== prevActiveQuery) {
    setPrevActiveQuery(activeQuery);
    setQueryInput(activeQuery);
  }

  useEffect(() => {
    lastPushedRef.current = activeQuery;
  }, [activeQuery]);

  function pushParams(nextQ: string, nextBrandSlug: string): void {
    const params = new URLSearchParams(searchParams.toString());
    const trimmedQ = nextQ.trim();
    if (trimmedQ) {
      params.set('q', trimmedQ);
    } else {
      params.delete('q');
    }
    if (nextBrandSlug) {
      params.set('brandSlug', nextBrandSlug);
    } else {
      params.delete('brandSlug');
    }
    params.delete('page');
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleSelectBrand(nextBrandSlug: string): void {
    const trimmed = queryInput.trim();
    lastPushedRef.current = trimmed;
    pushParams(trimmed, nextBrandSlug);
  }

  useEffect(() => {
    const trimmed = queryInput.trim();
    if (trimmed === lastPushedRef.current.trim()) {
      return;
    }
    const timer = setTimeout(() => {
      lastPushedRef.current = trimmed;
      pushParams(trimmed, activeBrandSlug);
    }, 350);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryInput, activeBrandSlug]);

  function handleSubmit(event: FormEvent): void {
    event.preventDefault();
    const trimmed = queryInput.trim();
    lastPushedRef.current = trimmed;
    pushParams(trimmed, activeBrandSlug);
  }

  function handleClearAll(): void {
    setQueryInput('');
    lastPushedRef.current = '';
    router.replace(pathname, { scroll: false });
  }

  const hasFilters = Boolean(activeQuery || activeBrandSlug);

  return (
    <div className="mt-8 space-y-4 rounded-2xl border border-brand-primary/12 bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form onSubmit={handleSubmit} className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-main/50"
            aria-hidden="true"
          />
          <input
            type="search"
            value={queryInput}
            onChange={(event) => setQueryInput(event.target.value)}
            placeholder={dict.searchPlaceholder}
            aria-label={dict.searchPlaceholder}
            className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface-soft/50 pl-10 pr-10 text-sm text-text-main placeholder:text-text-main/50 focus:border-brand-primary focus:bg-surface focus:outline-none"
          />
          {queryInput ? (
            <button
              type="button"
              onClick={() => {
                setQueryInput('');
                lastPushedRef.current = '';
                pushParams('', activeBrandSlug);
              }}
              aria-label={dict.clearFilters}
              className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-text-main/60 hover:bg-surface-soft hover:text-brand-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </form>

        {hasFilters ? (
          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-brand-primary/20 bg-surface-soft px-4 text-xs font-semibold text-brand-primary transition-colors hover:bg-brand-primary/10"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{dict.clearFilters}</span>
          </button>
        ) : null}
      </div>

      {brands.length > 0 ? (
        <div
          role="group"
          aria-label={dict.allBrandsLabel}
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            onClick={() => handleSelectBrand('')}
            className={`min-h-11 max-w-full cursor-pointer break-words rounded-full px-4 py-2 text-left text-xs font-semibold leading-snug transition-colors ${
              activeBrandSlug === ''
                ? 'bg-brand-primary text-white shadow-sm'
                : 'border border-brand-primary/15 bg-surface-soft/70 text-text-main hover:bg-surface-soft'
            }`}
          >
            {dict.allBrandsLabel}
          </button>

          {brands.map((brand) => {
            const label = locale === 'vi' ? brand.nameVi : brand.nameEn;
            const isSelected = activeBrandSlug === brand.slug;
            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => handleSelectBrand(isSelected ? '' : brand.slug)}
                className={`min-h-11 max-w-full cursor-pointer break-words rounded-full px-4 py-2 text-left text-xs font-semibold leading-snug transition-colors ${
                  isSelected
                    ? 'bg-brand-primary text-white shadow-sm'
                    : 'border border-brand-primary/15 bg-surface-soft/70 text-text-main hover:bg-surface-soft'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
