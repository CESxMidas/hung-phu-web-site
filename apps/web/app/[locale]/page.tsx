import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { BrandCard } from '@hungphu/ui';
import { getDictionary } from '@/src/i18n/dictionaries';
import {
  getBrandDetailPath,
  getContactAnchorPath,
  getEcosystemAnchorPath,
  isSupportedLocale,
} from '@/src/i18n/routes';
import { fetchPublicBrands } from '@/src/lib/api';

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    return {};
  }
  const dict = getDictionary(locale);
  const baseUrl = SITE_PLACEHOLDER_CONFIG.domain.replace(/\/+$/, '');

  return {
    title: dict.meta.homeTitle,
    description: dict.meta.homeDescription,
    alternates: {
      canonical: `${baseUrl}/${locale}`,
      languages: {
        vi: `${baseUrl}/vi`,
        en: `${baseUrl}/en`,
      },
    },
    openGraph: {
      title: dict.meta.homeTitle,
      description: dict.meta.homeDescription,
      type: 'website',
      locale: locale === 'vi' ? 'vi_VN' : 'en_US',
      siteName: dict.meta.siteName,
      images: ['/images/hung-phu-urban.webp'],
    },
  };
}

export default async function LocalizedHomePage({ params }: HomePageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const { brands, unavailable } = await fetchPublicBrands();

  return (
    <main>
      {/* Hero Section: Toàn cảnh Khu đô thị Hưng Phú */}
      <section className="relative overflow-hidden bg-brand-primary">
        <div className="relative min-h-[460px] w-full sm:min-h-[540px] lg:min-h-[600px]">
          <Image
            src="/images/hung-phu-urban.webp"
            alt={dict.hero.imageAlt}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/25"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto flex min-h-[460px] w-full max-w-7xl flex-col justify-end px-4 py-12 sm:min-h-[540px] sm:px-6 sm:py-16 lg:min-h-[600px] lg:px-8 lg:py-20">
            <div className="max-w-2xl">
              <span className="inline-flex items-center rounded-full bg-brand-accent px-3.5 py-1 text-xs font-semibold text-brand-primary">
                {dict.hero.badge}
              </span>
              <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                {dict.hero.title}
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
                {dict.hero.subtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={getEcosystemAnchorPath(locale)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-primary px-6 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>{dict.hero.primaryCta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href={getContactAnchorPath(locale)}
                  className="inline-flex min-h-11 items-center rounded-lg bg-surface px-6 py-2.5 text-sm font-semibold text-brand-primary transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {dict.hero.secondaryCta}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Hệ sinh thái Hưng Phú: 1 hàng 4 cột trên desktop */}
      <section
        id="he-sinh-thai"
        className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
      >
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl">
            {dict.ecosystem.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-text-main/80 sm:text-base">
            {dict.ecosystem.subtitle}
          </p>
        </div>

        {unavailable ? (
          <div
            role="status"
            className="mt-8 rounded-2xl border border-brand-primary/15 bg-surface p-6 text-sm text-text-main/80"
          >
            {dict.ecosystem.apiUnavailableNotice}
          </div>
        ) : brands.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-brand-primary/15 bg-surface p-6 text-sm text-text-main/80">
            {dict.ecosystem.emptyNotice}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {brands.map((brand) => {
              const name = locale === 'vi' ? brand.nameVi : brand.nameEn;
              const description = locale === 'vi' ? brand.descriptionVi : brand.descriptionEn;
              const href = getBrandDetailPath(locale, brand.slug);

              return (
                <BrandCard
                  key={brand.id}
                  name={name}
                  description={description}
                  imageUrl={brand.logoUrl}
                  href={href}
                  ctaLabel={dict.ecosystem.cardCta}
                  renderLink={(targetHref, className, children) => (
                    <Link href={targetHref} className={className}>
                      {children}
                    </Link>
                  )}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Giới thiệu Tòa nhà Thương mại Hưng Phú */}
      <section className="border-t border-brand-primary/10 bg-surface py-14 sm:py-16 lg:py-20">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-surface-soft lg:col-span-6">
            <Image
              src="/images/hung-phu-building.jpg"
              alt={dict.building.imageAlt}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          <div className="space-y-5 lg:col-span-6">
            <h2 className="text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl">
              {dict.building.title}
            </h2>
            <p className="text-sm leading-relaxed text-text-main/85 sm:text-base">
              {dict.building.description}
            </p>

            <ul className="space-y-2.5 text-sm text-text-main">
              {dict.building.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-brand-primary"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <Link
                href={getContactAnchorPath(locale)}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-secondary px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                <span>{dict.building.cta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
