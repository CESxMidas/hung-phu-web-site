import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { FadeInSection } from '@/src/components/FadeInSection';
import { SafeBrandImage } from '@/src/components/SafeBrandImage';
import { WebBrandCard } from '@/src/components/WebBrandCard';
import { getDictionary } from '@/src/i18n/dictionaries';
import {
  getContactAnchorPath,
  getEcosystemAnchorPath,
  getEcosystemDetailPath,
  getEcosystemListPath,
  getHomePath,
  getNewsDetailPath,
  getNewsListPath,
  isSupportedLocale,
} from '@/src/i18n/routes';
import { fetchPublicBrands, fetchPublicPosts } from '@/src/lib/api';
import { isEcosystemUpdating } from '@/src/lib/ecosystem-status';

export const dynamic = 'force-dynamic';

interface HomePageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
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

export default async function LocalizedHomePage({ params, searchParams }: HomePageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const resolvedSearch = await searchParams;
  const query = resolvedSearch.q?.trim() ?? '';
  const normalizedQuery = query.toLowerCase();

  const dict = getDictionary(locale);
  const [{ brands, unavailable }, { posts: latestPosts }] = await Promise.all([
    fetchPublicBrands(),
    fetchPublicPosts({ limit: 3 }),
  ]);

  const filteredBrands = normalizedQuery
    ? brands.filter((brand) =>
        [brand.nameVi, brand.nameEn, brand.descriptionVi, brand.descriptionEn].some((field) =>
          field.toLowerCase().includes(normalizedQuery)
        )
      )
    : brands.slice(0, 4);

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
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-accent px-6 py-2.5 text-sm font-semibold text-brand-primary transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>{dict.hero.primaryCta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href={getContactAnchorPath(locale)}
                  className="inline-flex min-h-11 items-center rounded-lg border border-white/40 bg-white/15 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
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
        <FadeInSection>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl">
                {dict.ecosystem.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-text-main/80 sm:text-base">
                {dict.ecosystem.subtitle}
              </p>
            </div>

            {query ? (
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-brand-primary/20 bg-surface px-4 py-1.5 text-sm text-text-main">
                <span>
                  {dict.ecosystem.filteringBy}:{' '}
                  <strong className="font-semibold text-brand-primary">{query}</strong>
                </span>
                <Link
                  href={getHomePath(locale)}
                  className="inline-flex min-h-9 items-center gap-1 rounded-full bg-surface-soft px-2.5 text-xs font-medium text-brand-secondary hover:bg-brand-primary/10 hover:text-brand-primary"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{dict.ecosystem.clearFilter}</span>
                </Link>
              </div>
            ) : (
              <Link
                href={getEcosystemListPath(locale)}
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-secondary hover:text-brand-primary"
              >
                <span>{dict.ecosystem.viewAll}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>

          {unavailable ? (
            <div
              role="status"
              className="mt-8 rounded-2xl border border-brand-primary/15 bg-surface p-6 text-sm text-text-main/80"
            >
              {dict.ecosystem.apiUnavailableNotice}
            </div>
          ) : filteredBrands.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-brand-primary/15 bg-surface p-6 text-sm text-text-main/80">
              {query ? dict.ecosystem.noSearchResults : dict.ecosystem.emptyNotice}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredBrands.map((brand) => {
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
                    statusBadge={isUpdating ? dict.ecosystem.updatingBadge : undefined}
                    href={href}
                    ctaLabel={dict.ecosystem.cardCta}
                  />
                );
              })}
            </div>
          )}
        </FadeInSection>
      </section>

      {/* Giới thiệu Tòa nhà Thương mại Hưng Phú */}
      <section className="border-t border-brand-primary/10 bg-surface py-14 sm:py-16 lg:py-20">
        <FadeInSection className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-surface-soft lg:col-span-6">
            <Image
              src="/images/hung-phu-building.jpg"
              alt={dict.building.imageAlt}
              fill
              loading="eager"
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
        </FadeInSection>
      </section>

      {/* Tin tức & Sự kiện nổi bật (hiển thị khi có bài đã xuất bản) */}
      {latestPosts.length > 0 ? (
        <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <FadeInSection>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl">
                  {dict.news.homeSectionTitle}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-text-main/80 sm:text-base">
                  {dict.news.homeSectionSubtitle}
                </p>
              </div>
              <Link
                href={getNewsListPath(locale)}
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-secondary hover:text-brand-primary"
              >
                <span>{dict.news.viewAll}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {latestPosts.map((post) => {
                const title = locale === 'vi' ? post.titleVi : post.titleEn;
                const excerpt =
                  (locale === 'vi' ? post.excerptVi : post.excerptEn) ||
                  (locale === 'vi' ? post.contentVi : post.contentEn);
                const href = getNewsDetailPath(locale, post.slug);

                return (
                  <article
                    key={post.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-brand-primary/12 bg-surface shadow-sm transition-shadow hover:shadow-md"
                  >
                    <Link
                      href={href}
                      className="relative aspect-video w-full overflow-hidden bg-surface-soft"
                    >
                      <SafeBrandImage
                        src={post.thumbnailUrl}
                        fallbackSrc="/images/hung-phu-urban.webp"
                        alt={title}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="line-clamp-2 text-lg font-bold leading-snug text-brand-primary">
                        <Link href={href} className="hover:underline">
                          {title}
                        </Link>
                      </h3>
                      <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-text-main/80">
                        {excerpt}
                      </p>
                      <Link
                        href={href}
                        className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-secondary hover:text-brand-primary"
                      >
                        <span>{dict.news.readMore}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </FadeInSection>
        </section>
      ) : null}
    </main>
  );
}
