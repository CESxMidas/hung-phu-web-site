import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
} from 'lucide-react';
import {
  type Brand,
  type Locale,
  type PostWithRelations,
  extractDigits,
  splitContactPhones,
} from '@hungphu/shared';
import { EcosystemGallery } from '@/src/components/EcosystemGallery';
import { SafeBrandImage } from '@/src/components/SafeBrandImage';
import { WebBrandCard } from '@/src/components/WebBrandCard';
import { getDictionary } from '@/src/i18n/dictionaries';
import {
  getEcosystemDetailPath,
  getEcosystemListPath,
  getNewsDetailPath,
} from '@/src/i18n/routes';
import { isEcosystemUpdating } from '@/src/lib/ecosystem-status';

interface BrandDetailViewProps {
  locale: Locale;
  brand: Brand;
  relatedPosts?: PostWithRelations[];
  otherBrands: Brand[];
}

const FALLBACK_BRAND_COVER = '/images/hung-phu-building.jpg';
const FALLBACK_POST_COVER = '/images/hung-phu-urban.webp';

function buildGalleryImages(brand: Brand): string[] {
  const cover = brand.logoUrl?.trim() ? brand.logoUrl.trim() : FALLBACK_BRAND_COVER;
  const extras = (brand.galleryUrls ?? []).map((url) => url.trim()).filter(Boolean);
  return Array.from(new Set([cover, ...extras]));
}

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

export function BrandDetailView({
  locale,
  brand,
  relatedPosts = [],
  otherBrands,
}: BrandDetailViewProps) {
  const fullDict = getDictionary(locale);
  const dict = fullDict.brandDetail;
  const updatingBadge = fullDict.ecosystem.updatingBadge;
  const name = locale === 'vi' ? brand.nameVi : brand.nameEn;
  const description = locale === 'vi' ? brand.descriptionVi : brand.descriptionEn;
  const openingHours =
    (locale === 'vi' ? brand.openingHoursVi : brand.openingHoursEn)?.trim() ?? '';
  const venueAddress = (locale === 'vi' ? brand.addressVi : brand.addressEn)?.trim() ?? '';
  const contactPhones = splitContactPhones(brand.phone);
  const updatingLabel = fullDict.footer.updatingLabel;
  const galleryImages = buildGalleryImages(brand);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <Link
        href={getEcosystemListPath(locale)}
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-brand-secondary hover:text-brand-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{dict.backToEcosystem}</span>
      </Link>

      <article className="mt-6 grid items-start gap-6 rounded-2xl border border-brand-primary/12 bg-surface p-4 sm:gap-8 sm:p-8 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 lg:col-span-6">
          <EcosystemGallery images={galleryImages} altPrefix={name} locale={locale} />
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-6">
          <h1 className="break-words text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl">
            {name}
          </h1>
          <p className="whitespace-pre-line break-words text-sm leading-relaxed text-text-main/85 sm:text-base">
            {description || dict.statusUpdating}
          </p>

          <ul className="space-y-2.5 rounded-xl border border-brand-primary/15 bg-surface-soft/75 p-4 text-sm">
            <li className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
              <div className="min-w-0">
                <span className="inline font-semibold text-brand-primary">
                  {dict.openingHoursLabel}:{' '}
                </span>
                <span className="inline text-text-main">
                  {openingHours ? (
                    openingHours
                  ) : (
                    <span className="italic text-text-main/80">{updatingLabel}</span>
                  )}
                </span>
              </div>
            </li>

            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
              <div className="min-w-0">
                <span className="inline font-semibold text-brand-primary">{dict.phoneLabel}: </span>
                <span className="inline">
                  {contactPhones.length > 0 ? (
                    contactPhones.map((phoneNumber, idx) => (
                      <span key={phoneNumber} className="inline-flex items-center">
                        {idx > 0 ? <span className="mx-1.5 text-text-main/60">/</span> : null}
                        <a
                          href={`tel:${extractDigits(phoneNumber)}`}
                          className="inline-flex min-h-9 items-center font-semibold text-brand-primary hover:underline"
                        >
                          {phoneNumber}
                        </a>
                      </span>
                    ))
                  ) : (
                    <span className="italic text-text-main/80">{updatingLabel}</span>
                  )}
                </span>
              </div>
            </li>

            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
              <div className="min-w-0">
                <span className="inline font-semibold text-brand-primary">{dict.addressLabel}: </span>
                <span className="inline break-words text-text-main">
                  {venueAddress ? (
                    venueAddress
                  ) : (
                    <span className="italic text-text-main/80">{updatingLabel}</span>
                  )}
                </span>
              </div>
            </li>
          </ul>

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

      {relatedPosts.length > 0 ? (
        <section className="mt-14">
          <div className="max-w-2xl">
            <h2 className="text-xl font-bold tracking-tight text-brand-primary sm:text-2xl">
              {dict.relatedPostsTitlePrefix} {name}
            </h2>
            <p className="mt-1.5 text-sm text-text-main/75">{dict.relatedPostsSubtitle}</p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts.map((post) => {
              const postTitle = locale === 'vi' ? post.titleVi : post.titleEn;
              const postExcerpt =
                (locale === 'vi' ? post.excerptVi : post.excerptEn) ||
                (locale === 'vi' ? post.contentVi : post.contentEn);
              const postHref = getNewsDetailPath(locale, post.slug);
              const dateLabel = formatPublishedDate(post.publishedAt ?? post.createdAt, locale);

              return (
                <article
                  key={post.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-brand-primary/12 bg-surface shadow-sm transition-shadow hover:shadow-md"
                >
                  <Link
                    href={postHref}
                    className="relative aspect-video w-full overflow-hidden bg-surface-soft"
                  >
                    <SafeBrandImage
                      src={post.thumbnailUrl}
                      fallbackSrc={FALLBACK_POST_COVER}
                      alt={postTitle}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col p-5">
                    {dateLabel ? (
                      <div className="flex items-center gap-1.5 text-xs text-text-main/70">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{dateLabel}</span>
                      </div>
                    ) : null}

                    <h3 className="mt-2 line-clamp-2 text-lg font-bold leading-snug text-brand-primary">
                      <Link href={postHref} className="hover:underline">
                        {postTitle}
                      </Link>
                    </h3>

                    <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-text-main/80">
                      {postExcerpt}
                    </p>

                    <Link
                      href={postHref}
                      className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-secondary hover:text-brand-primary"
                    >
                      <span>{dict.readMorePost}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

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
              const href = getEcosystemDetailPath(locale, item.slug);
              const isUpdating = isEcosystemUpdating(item.slug, itemDesc);

              return (
                <WebBrandCard
                  key={item.id}
                  name={itemName}
                  description={itemDesc}
                  imageUrl={item.logoUrl}
                  statusBadge={isUpdating ? updatingBadge : undefined}
                  href={href}
                  ctaLabel={dict.cardCta}
                />
              );
            })}
          </div>
        </section>
      ) : null}
    </main>
  );
}
