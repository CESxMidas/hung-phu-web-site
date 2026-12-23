import { ArrowRight, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import {
  type AboutPage,
  type Brand,
  CORPORATE_LEGAL_INFO,
  type Locale,
  type SiteSettings,
  isSafeHref,
} from '@hungphu/shared';
import { BusinessLinesSection } from '@/src/components/BusinessLinesSection';
import { FadeInSection } from '@/src/components/FadeInSection';
import { LazyGoogleMap } from '@/src/components/LazyGoogleMap';
import { PalmCornerAccent, PalmSectionDivider } from '@/src/components/PalmMotif';
import { SafeBrandImage } from '@/src/components/SafeBrandImage';
import { getDictionary } from '@/src/i18n/dictionaries';
import {
  getContactPath,
  getEcosystemDetailPath,
  getEcosystemListPath,
} from '@/src/i18n/routes';

interface AboutPageViewProps {
  locale: Locale;
  about: AboutPage;
  brands: Brand[];
  settings: SiteSettings;
}

function buildGoogleMapsEmbedUrl(
  rawMapUrl: string | null | undefined,
  fallbackAddress: string,
  locale: Locale
): string {
  const hl = locale === 'vi' ? 'vi' : 'en';

  if (rawMapUrl) {
    try {
      const parsed = new URL(rawMapUrl.trim());
      const isGoogleHost =
        parsed.hostname === 'maps.google.com' ||
        parsed.hostname === 'www.google.com' ||
        parsed.hostname.endsWith('.google.com');

      if ((parsed.protocol === 'https:' || parsed.protocol === 'http:') && isGoogleHost) {
        const cid = parsed.searchParams.get('cid')?.trim();
        if (cid && /^\d+$/.test(cid)) {
          return `https://maps.google.com/maps?cid=${encodeURIComponent(cid)}&hl=${hl}&z=16&output=embed`;
        }
      }
    } catch {
      // Fallback tìm theo địa chỉ bên dưới
    }
  }

  return `https://maps.google.com/maps?q=${encodeURIComponent(fallbackAddress)}&hl=${hl}&z=16&output=embed`;
}

function getSafeExternalUrl(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed || !isSafeHref(trimmed) || trimmed.startsWith('/')) {
    return null;
  }
  return trimmed;
}

export function AboutPageView({ locale, about, brands, settings }: AboutPageViewProps) {
  const fullDict = getDictionary(locale);
  const dict = fullDict.about;

  const heroTitle = locale === 'vi' ? about.heroTitleVi : about.heroTitleEn;
  const heroSubtitle = locale === 'vi' ? about.heroSubtitleVi : about.heroSubtitleEn;
  const storyTitle = locale === 'vi' ? about.storyTitleVi : about.storyTitleEn;
  const storyContent = locale === 'vi' ? about.storyContentVi : about.storyContentEn;
  const storyParagraphs = storyContent
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const visionTitle = locale === 'vi' ? about.visionTitleVi : about.visionTitleEn;
  const visionBody = locale === 'vi' ? about.visionBodyVi : about.visionBodyEn;
  const missionTitle = locale === 'vi' ? about.missionTitleVi : about.missionTitleEn;
  const missionBody = locale === 'vi' ? about.missionBodyVi : about.missionBodyEn;

  const addressValue = locale === 'vi' ? settings.addressVi : settings.addressEn;
  const taxCodeValue = settings.taxCode?.trim() || CORPORATE_LEGAL_INFO.taxCode;
  const registeredAddressValue =
    (locale === 'vi' ? settings.registeredAddressVi : settings.registeredAddressEn)?.trim() ||
    (locale === 'vi'
      ? CORPORATE_LEGAL_INFO.registeredAddressVi
      : CORPORATE_LEGAL_INFO.registeredAddressEn);
  const registrationSummary =
    locale === 'vi'
      ? `Do Phòng ĐKKD – Sở KH&ĐT tỉnh Bến Tre cấp ngày ${CORPORATE_LEGAL_INFO.establishedDate}`
      : `Issued ${CORPORATE_LEGAL_INFO.establishedDate} by Business Registration Office – Ben Tre DPI`;

  const safeMapUrl = getSafeExternalUrl(settings.mapUrl);
  const safeHotelUrl = getSafeExternalUrl(settings.hotelWebsiteUrl);
  const embedMapUrl = buildGoogleMapsEmbedUrl(settings.mapUrl, addressValue, locale);
  const resolvedHeroImage =
    !about.heroImageUrl?.trim() || about.heroImageUrl.trim() === '/images/hung-phu-urban.webp'
      ? '/images/about-community.jpg'
      : about.heroImageUrl;

  return (
    <main className="bg-surface text-text-main">
      {/* Khối 1: Mở đầu & Câu chuyện Hưng Phú */}
      <section className="relative overflow-hidden border-b border-brand-primary/12 bg-gradient-to-br from-surface-soft via-brand-sand to-brand-jade/45 py-10 sm:py-12">
        <PalmCornerAccent position="top-right" tone="emerald" size="lg" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="min-w-0 lg:col-span-7">
              <div className="flex items-center gap-3">
                <span className="h-1 w-12 rounded-full bg-gradient-to-r from-brand-accent to-brand-leaf" aria-hidden="true" />
                <span className="rounded-full bg-brand-jade px-3 py-0.5 text-xs font-semibold text-brand-primary">
                  {dict.heroSlogan}
                </span>
              </div>

              <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-brand-primary sm:text-4xl lg:text-5xl">
                {heroTitle}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-main/85 sm:text-base">
                {heroSubtitle}
              </p>

              {about.stats.length > 0 ? (
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {about.stats.map((stat, index) => (
                    <div
                      key={index}
                      className="hp-card-lift rounded-xl border border-brand-primary/15 border-t-2 border-t-brand-accent bg-surface px-3.5 py-3 shadow-2xs"
                    >
                      <p className="text-lg font-bold tracking-tight text-brand-primary sm:text-xl">
                        {stat.value}
                      </p>
                      <p className="mt-0.5 text-xs leading-snug text-text-main/80">
                        {locale === 'vi' ? stat.labelVi : stat.labelEn}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="min-w-0 lg:col-span-5">
              <div className="group overflow-hidden rounded-2xl border border-brand-primary/15 bg-surface p-2 shadow-md">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-soft">
                  <SafeBrandImage
                    src={resolvedHeroImage}
                    fallbackSrc="/images/about-community.jpg"
                    alt={heroTitle}
                    priority
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <FadeInSection>
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="min-w-0 lg:col-span-5">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-brand-primary/12 bg-surface-soft">
                <SafeBrandImage
                  src={about.storyImageUrl}
                  fallbackSrc="/images/hung-phu-building.jpg"
                  alt={storyTitle}
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <div className="mb-3 h-1 w-10 rounded-full bg-brand-accent" aria-hidden="true" />
              <h2 className="text-2xl font-bold leading-snug tracking-tight text-brand-primary sm:text-3xl">
                {storyTitle}
              </h2>

              <div className="mt-4 max-w-[65ch] space-y-3.5 text-sm leading-relaxed text-text-main/90 sm:text-base">
                {storyParagraphs.map((paragraph, index) => (
                  <p key={index} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </FadeInSection>
      </section>

      {/* Khối 2: Tầm nhìn, Sứ mệnh & Giá trị vận hành */}
      <section className="relative overflow-hidden border-y border-brand-primary/10 bg-gradient-to-br from-surface-soft via-brand-sand to-surface-soft py-10 sm:py-12">
        <PalmCornerAccent position="bottom-left" tone="gold" size="md" />
        <FadeInSection className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
            <div>
              <div className="mb-3 h-1 w-10 rounded-full bg-brand-accent" aria-hidden="true" />
              <h2 className="text-2xl font-bold text-brand-primary">{visionTitle}</h2>
              <p className="mt-2.5 max-w-[65ch] text-sm leading-relaxed text-text-main/90 sm:text-base">
                {visionBody}
              </p>
            </div>

            <div className="border-t border-brand-primary/15 pt-7 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <div className="mb-3 h-1 w-10 rounded-full bg-brand-accent" aria-hidden="true" />
              <h2 className="text-2xl font-bold text-brand-primary">{missionTitle}</h2>
              <p className="mt-2.5 max-w-[65ch] text-sm leading-relaxed text-text-main/90 sm:text-base">
                {missionBody}
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-brand-primary/15 pt-8">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {about.coreValues.map((value, index) => (
                <div key={index} className="border-t-2 border-brand-accent pt-3.5">
                  <h3 className="text-base font-bold text-brand-primary">
                    {locale === 'vi' ? value.titleVi : value.titleEn}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-main/85">
                    {locale === 'vi' ? value.descriptionVi : value.descriptionEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </FadeInSection>
      </section>

      <PalmSectionDivider className="pt-2" />

      {/* Khối 3: Lĩnh vực hoạt động & Định hướng mở rộng */}
      <section
        aria-labelledby="business-lines-heading"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
      >
        <div className="space-y-8">
          <BusinessLinesSection locale={locale} />

          <div className="border-t border-brand-primary/12 pt-8">
            {brands.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-brand-primary">
                    {dict.ecosystemTitle}:
                  </span>
                  {brands.map((brand) => (
                    <Link
                      key={brand.id}
                      href={getEcosystemDetailPath(locale, brand.slug)}
                      className="inline-flex min-h-11 items-center rounded-full border border-brand-primary/20 bg-surface-soft/75 px-4 text-xs font-semibold text-brand-primary transition-colors hover:bg-brand-accent/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:text-sm"
                    >
                      {locale === 'vi' ? brand.nameVi : brand.nameEn}
                    </Link>
                  ))}
                </div>

                <Link
                  href={getEcosystemListPath(locale)}
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-secondary hover:text-brand-primary"
                >
                  <span>{dict.ecosystemViewAll}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : null}

            {about.futurePlans.length > 0 ? (
              <div className="mt-6">
                <div className="max-w-2xl">
                  <h2 className="text-xl font-bold text-brand-primary sm:text-2xl">
                    {dict.futureTitle}
                  </h2>
                  <p className="mt-1 text-sm text-text-main/80">{dict.futureSubtitle}</p>
                </div>

                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  {about.futurePlans.map((plan, index) => {
                    const title = locale === 'vi' ? plan.titleVi : plan.titleEn;
                    const description = locale === 'vi' ? plan.descriptionVi : plan.descriptionEn;
                    const statusLabel = locale === 'vi' ? plan.statusLabelVi : plan.statusLabelEn;

                    return (
                      <div
                        key={index}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-primary/15 bg-surface-soft/55 p-5"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-lg font-bold text-brand-primary">{title}</h3>
                            <span className="inline-flex items-center rounded-full border border-brand-primary/20 bg-surface px-3 py-0.5 text-xs font-medium text-brand-primary">
                              {statusLabel}
                            </span>
                          </div>
                          <p className="mt-2 text-sm leading-relaxed text-text-main/85">
                            {description}
                          </p>
                        </div>

                        {plan.linkType === 'HOTEL_SETTING' && safeHotelUrl ? (
                          <div>
                            <a
                              href={safeHotelUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 text-sm font-semibold text-brand-primary transition-colors hover:bg-surface-soft"
                            >
                              <span>{dict.hotelDetailCta}</span>
                              <ExternalLink className="h-4 w-4" aria-hidden="true" />
                            </a>
                          </div>
                        ) : plan.linkType === 'CONTACT' ? (
                          <div>
                            <Link
                              href={getContactPath(locale)}
                              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-secondary hover:text-brand-primary"
                            >
                              <span>{dict.contactCoopCta}</span>
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Khối 4: Trụ sở, Thông tin pháp lý gọn & Bản đồ */}
      <section className="border-t border-brand-primary/10 bg-surface-soft/65 py-10 sm:py-12">
        <FadeInSection className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="min-w-0 space-y-5 lg:col-span-5">
              <div>
                <div className="mb-3 h-1 w-10 rounded-full bg-brand-accent" aria-hidden="true" />
                <h2 className="text-2xl font-bold text-brand-primary sm:text-3xl">
                  {dict.locationTitle}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-text-main/80 sm:text-base">
                  {dict.locationSubtitle}
                </p>
              </div>

              <div className="space-y-2.5 rounded-xl border border-brand-primary/15 bg-surface p-4 text-xs sm:text-sm">
                <p className="font-semibold text-brand-primary">{dict.legalTitle}</p>
                <p className="text-text-main">
                  <span className="font-medium">{dict.companyNameLabel}:</span>{' '}
                  {fullDict.footer.companyName}
                </p>
                <p className="text-text-main">
                  <span className="font-medium">{dict.taxCodeLabel}:</span>{' '}
                  <span className="font-mono font-semibold text-brand-primary">
                    {taxCodeValue}
                  </span>
                </p>
                <p className="text-text-main">
                  <span className="font-medium">{dict.licenseLabel}:</span> {registrationSummary}
                </p>
                <p className="text-text-main">
                  <span className="font-medium">{dict.registeredAddressLabel}:</span>{' '}
                  {registeredAddressValue}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={getContactPath(locale)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                >
                  <span>{dict.contactButton}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                {safeMapUrl ? (
                  <a
                    href={safeMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 py-2.5 text-sm font-semibold text-brand-primary transition-colors hover:bg-surface-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                  >
                    <span>{dict.directionsCta}</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <LazyGoogleMap
                embedUrl={embedMapUrl}
                iframeTitle={dict.mapIframeTitle}
                address={addressValue}
                loadButtonLabel={dict.loadMapLabel}
                facadeHint={dict.mapFacadeHint}
                directionsCta={dict.directionsCta}
                externalMapUrl={safeMapUrl}
              />
            </div>
          </div>
        </FadeInSection>
      </section>
    </main>
  );
}
