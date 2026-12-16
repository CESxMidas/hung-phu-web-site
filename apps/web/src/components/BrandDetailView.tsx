import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import type { Brand, Locale } from '@hungphu/shared';
import { BrandCard } from '@hungphu/ui';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getBrandDetailPath, getEcosystemAnchorPath } from '@/src/i18n/routes';

interface BrandDetailViewProps {
  locale: Locale;
  brand: Brand;
  otherBrands: Brand[];
}

const FALLBACK_IMAGE = '/images/hung-phu-building.jpg';

export function BrandDetailView({ locale, brand, otherBrands }: BrandDetailViewProps) {
  const dict = getDictionary(locale).brandDetail;
  const name = locale === 'vi' ? brand.nameVi : brand.nameEn;
  const description = locale === 'vi' ? brand.descriptionVi : brand.descriptionEn;
  const imageSrc = brand.logoUrl?.trim() ? brand.logoUrl.trim() : FALLBACK_IMAGE;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <Link
        href={getEcosystemAnchorPath(locale)}
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-brand-secondary hover:text-brand-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{dict.backToEcosystem}</span>
      </Link>

      <article className="mt-6 grid items-start gap-8 rounded-2xl border border-brand-primary/12 bg-surface p-6 sm:p-8 lg:grid-cols-12 lg:gap-10">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-soft lg:col-span-6">
          <Image
            src={imageSrc}
            alt={name}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>

        <div className="space-y-4 lg:col-span-6">
          <h1 className="text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl">
            {name}
          </h1>
          <p className="whitespace-pre-line text-sm leading-relaxed text-text-main/85 sm:text-base">
            {description || dict.statusUpdating}
          </p>

          {brand.externalUrl ? (
            <div className="pt-3">
              <a
                href={brand.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-primary px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                <span>{dict.visitExternalSite}</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          ) : null}
        </div>
      </article>

      {otherBrands.length > 0 ? (
        <section className="mt-14">
          <div className="max-w-2xl">
            <h2 className="text-xl font-bold tracking-tight text-brand-primary sm:text-2xl">
              {dict.otherBrandsTitle}
            </h2>
            <p className="mt-1.5 text-sm text-text-main/75">{dict.otherBrandsSubtitle}</p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {otherBrands.map((item) => {
              const itemName = locale === 'vi' ? item.nameVi : item.nameEn;
              const itemDesc = locale === 'vi' ? item.descriptionVi : item.descriptionEn;
              const href = getBrandDetailPath(locale, item.slug);

              return (
                <BrandCard
                  key={item.id}
                  name={itemName}
                  description={itemDesc}
                  imageUrl={item.logoUrl}
                  href={href}
                  ctaLabel={dict.cardCta}
                  renderLink={(targetHref, className, children) => (
                    <Link href={targetHref} className={className}>
                      {children}
                    </Link>
                  )}
                />
              );
            })}
          </div>
        </section>
      ) : null}
    </main>
  );
}
