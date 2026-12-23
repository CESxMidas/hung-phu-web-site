import {
  ArrowRight,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import Link from 'next/link';
import {
  type AboutPage,
  type Brand,
  CORPORATE_LEGAL_INFO,
  DEFAULT_SITE_SETTINGS,
  type Locale,
  type SiteSettings,
  isRealContactNumber,
  isSafeHref,
} from '@hungphu/shared';
import { BusinessLinesSection } from '@/src/components/BusinessLinesSection';
import { FadeInSection } from '@/src/components/FadeInSection';
import { LazyGoogleMap } from '@/src/components/LazyGoogleMap';
import { SafeBrandImage } from '@/src/components/SafeBrandImage';
import { WebBrandCard } from '@/src/components/WebBrandCard';
import { getDictionary } from '@/src/i18n/dictionaries';
import {
  getContactPath,
  getEcosystemDetailPath,
  getEcosystemListPath,
} from '@/src/i18n/routes';
import { isEcosystemUpdating } from '@/src/lib/ecosystem-status';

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
  const workingHoursValue = locale === 'vi' ? settings.workingHoursVi : settings.workingHoursEn;
  const taxCodeValue = settings.taxCode?.trim() || CORPORATE_LEGAL_INFO.taxCode;
  const licenseValue =
    (locale === 'vi' ? settings.businessLicenseVi : settings.businessLicenseEn)?.trim() ||
    (locale === 'vi'
      ? DEFAULT_SITE_SETTINGS.businessLicenseVi
      : DEFAULT_SITE_SETTINGS.businessLicenseEn);
  const registeredAddressValue =
    (locale === 'vi' ? settings.registeredAddressVi : settings.registeredAddressEn)?.trim() ||
    (locale === 'vi'
      ? CORPORATE_LEGAL_INFO.registeredAddressVi
      : CORPORATE_LEGAL_INFO.registeredAddressEn);
  const companyLegalName =
    locale === 'vi' ? CORPORATE_LEGAL_INFO.fullNameVi : CORPORATE_LEGAL_INFO.fullNameEn;
  const companyShortName =
    locale === 'vi' ? CORPORATE_LEGAL_INFO.shortNameVi : CORPORATE_LEGAL_INFO.shortNameEn;
  const legalFormValue =
    locale === 'vi' ? CORPORATE_LEGAL_INFO.legalFormVi : CORPORATE_LEGAL_INFO.legalFormEn;
  const charterCapitalCompact =
    locale === 'vi'
      ? CORPORATE_LEGAL_INFO.charterCapitalCompactVi
      : CORPORATE_LEGAL_INFO.charterCapitalCompactEn;
  const charterCapitalFull =
    locale === 'vi' ? CORPORATE_LEGAL_INFO.charterCapitalVi : CORPORATE_LEGAL_INFO.charterCapitalEn;
  const representativeTitle =
    locale === 'vi'
      ? CORPORATE_LEGAL_INFO.legalRepresentativeTitleVi
      : CORPORATE_LEGAL_INFO.legalRepresentativeTitleEn;
  const legalStatusValue =
    locale === 'vi' ? CORPORATE_LEGAL_INFO.statusVi : CORPORATE_LEGAL_INFO.statusEn;
  const safeMapUrl = getSafeExternalUrl(settings.mapUrl);
  const safeHotelUrl = getSafeExternalUrl(settings.hotelWebsiteUrl);
  const embedMapUrl = buildGoogleMapsEmbedUrl(settings.mapUrl, addressValue, locale);

  return (
    <main className="bg-surface text-text-main">
      {/* Khối 1: Editorial Corporate Profile Header (tách biệt hoàn toàn khỏi Hero Trang chủ) */}
      <section className="border-b border-brand-primary/12 bg-surface-soft py-10 sm:py-14 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="min-w-0 lg:col-span-7">
              <div className="flex items-center gap-3">
                <span className="h-1 w-12 rounded-full bg-brand-accent" aria-hidden="true" />
                <span className="text-sm font-semibold text-brand-primary">{dict.heroSlogan}</span>
              </div>

              <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-brand-primary sm:text-4xl lg:text-5xl">
                {heroTitle}
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-text-main/85 sm:text-base">
                {heroSubtitle}
              </p>

              <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4">
                <div className="rounded-xl border border-brand-primary/15 bg-surface px-4 py-3.5 shadow-2xs">
                  <p className="text-xs font-medium text-text-main/70">{dict.taxCodeLabel}</p>
                  <p className="mt-1 font-mono text-base font-bold text-brand-primary sm:text-lg">
                    {taxCodeValue}
                  </p>
                </div>

                <div className="rounded-xl border border-brand-primary/15 bg-surface px-4 py-3.5 shadow-2xs">
                  <p className="text-xs font-medium text-text-main/70">{dict.establishedLabel}</p>
                  <p className="mt-1 text-base font-bold text-brand-primary sm:text-lg">
                    {CORPORATE_LEGAL_INFO.establishedDate}
                  </p>
                </div>

                <div className="rounded-xl border border-brand-primary/15 bg-surface px-4 py-3.5 shadow-2xs">
                  <p className="text-xs font-medium text-text-main/70">{dict.charterCapitalLabel}</p>
                  <p className="mt-1 text-base font-bold text-brand-primary sm:text-lg">
                    {charterCapitalCompact}
                  </p>
                </div>

                <div className="rounded-xl border border-brand-primary/15 bg-surface px-4 py-3.5 shadow-2xs">
                  <p className="text-xs font-medium text-text-main/70">
                    {dict.representativeLabel}
                  </p>
                  <p className="mt-1 text-base font-bold text-brand-primary sm:text-lg">
                    {representativeTitle}
                  </p>
                </div>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-brand-primary/15 bg-surface p-2 shadow-sm">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-soft">
                  <SafeBrandImage
                    src={about.heroImageUrl}
                    fallbackSrc="/images/hung-phu-urban.webp"
                    alt={heroTitle}
                    priority
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover"
                  />
                </div>
                <div className="flex items-start gap-2 px-2 pt-3 pb-1 text-xs leading-relaxed text-text-main/80">
                  <MapPin
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-primary"
                    aria-hidden="true"
                  />
                  <span>{registeredAddressValue}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Khối 2: Câu chuyện & Quy mô Khu đô thị */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <FadeInSection>
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            <div className="min-w-0 lg:col-span-6">
              <div className="mb-3 h-1 w-10 rounded-full bg-brand-accent" aria-hidden="true" />
              <h2 className="text-2xl font-bold leading-snug tracking-tight text-brand-primary sm:text-3xl">
                {storyTitle}
              </h2>

              <div className="mt-5 max-w-[65ch] space-y-4 text-base leading-relaxed text-text-main/90">
                {storyParagraphs.map((paragraph, index) => (
                  <p key={index} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>

            <div className="min-w-0 space-y-5 lg:col-span-6">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-brand-primary/12 bg-surface-soft">
                <SafeBrandImage
                  src={about.storyImageUrl}
                  fallbackSrc="/images/hung-phu-building.jpg"
                  alt={storyTitle}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {about.stats.map((stat, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-brand-primary/15 bg-surface px-4 py-3.5"
                  >
                    <p className="text-xl font-bold tracking-tight text-brand-primary sm:text-2xl">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-xs leading-snug text-text-main/80 sm:text-sm">
                      {locale === 'vi' ? stat.labelVi : stat.labelEn}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </FadeInSection>
      </section>

      {/* Khối 3: Tầm nhìn, Sứ mệnh & Giá trị vận hành */}
      <section className="border-y border-brand-primary/10 bg-surface-soft py-14 sm:py-16">
        <FadeInSection className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
            <div>
              <div className="mb-3 h-1 w-10 rounded-full bg-brand-accent" aria-hidden="true" />
              <h2 className="text-2xl font-bold text-brand-primary">{visionTitle}</h2>
              <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-text-main/90">
                {visionBody}
              </p>
            </div>

            <div className="border-t border-brand-primary/15 pt-8 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
              <div className="mb-3 h-1 w-10 rounded-full bg-brand-accent" aria-hidden="true" />
              <h2 className="text-2xl font-bold text-brand-primary">{missionTitle}</h2>
              <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-text-main/90">
                {missionBody}
              </p>
            </div>
          </div>

          <div className="mt-12 border-t border-brand-primary/15 pt-10">
            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
              {about.coreValues.map((value, index) => (
                <div key={index} className="border-t-2 border-brand-accent pt-4">
                  <h3 className="text-base font-bold text-brand-primary">
                    {locale === 'vi' ? value.titleVi : value.titleEn}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-text-main/85">
                    {locale === 'vi' ? value.descriptionVi : value.descriptionEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </FadeInSection>
      </section>

      {/* Khối 4: Lĩnh vực hoạt động (4 trụ cột + 22 ngành VSIC theo ĐKDN) */}
      <BusinessLinesSection locale={locale} />

      {/* Khối 5: Hệ sinh thái hiện tại & Định hướng mở rộng */}
      <section className="border-t border-brand-primary/10 bg-surface-soft/35 py-14 sm:py-16">
        <FadeInSection className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          <div>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="mb-3 h-1 w-10 rounded-full bg-brand-accent" aria-hidden="true" />
                <h2 className="text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl">
                  {dict.ecosystemTitle}
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-text-main/80 sm:text-base">
                  {dict.ecosystemSubtitle}
                </p>
              </div>

              <Link
                href={getEcosystemListPath(locale)}
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-secondary hover:text-brand-primary"
              >
                <span>{dict.ecosystemViewAll}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {brands.length > 0 ? (
              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {brands.map((brand) => {
                  const name = locale === 'vi' ? brand.nameVi : brand.nameEn;
                  const description = locale === 'vi' ? brand.descriptionVi : brand.descriptionEn;
                  const isUpdating = isEcosystemUpdating(brand.slug, description);

                  return (
                    <WebBrandCard
                      key={brand.id}
                      name={name}
                      description={description}
                      imageUrl={brand.logoUrl}
                      statusBadge={isUpdating ? fullDict.ecosystem.updatingBadge : undefined}
                      href={getEcosystemDetailPath(locale, brand.slug)}
                      ctaLabel={fullDict.ecosystem.cardCta}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-brand-primary/15 bg-surface-soft/50 p-6 text-sm text-text-main/80">
                {fullDict.ecosystem.emptyNotice}
              </div>
            )}
          </div>

          {about.futurePlans.length > 0 ? (
            <div className="border-t border-brand-primary/12 pt-10">
              <div className="max-w-2xl">
                <h2 className="text-xl font-bold text-brand-primary sm:text-2xl">
                  {dict.futureTitle}
                </h2>
                <p className="mt-1.5 text-sm text-text-main/80">{dict.futureSubtitle}</p>
              </div>

              <div className="mt-6 grid gap-5 md:grid-cols-2">
                {about.futurePlans.map((plan, index) => {
                  const title = locale === 'vi' ? plan.titleVi : plan.titleEn;
                  const description = locale === 'vi' ? plan.descriptionVi : plan.descriptionEn;
                  const statusLabel = locale === 'vi' ? plan.statusLabelVi : plan.statusLabelEn;

                  return (
                    <div
                      key={index}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-primary/15 bg-surface-soft/55 p-6"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-lg font-bold text-brand-primary">{title}</h3>
                          <span className="inline-flex items-center rounded-full border border-brand-primary/20 bg-surface px-3 py-0.5 text-xs font-medium text-brand-primary">
                            {statusLabel}
                          </span>
                        </div>
                        <p className="mt-2.5 text-sm leading-relaxed text-text-main/85">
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
        </FadeInSection>
      </section>

      {/* Khối 5: Vị trí thực tế, Bản đồ nhúng & Kêu gọi kết nối */}
      <section className="border-t border-brand-primary/10 bg-surface-soft/65 py-14 sm:py-16">
        <FadeInSection className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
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

              <ul className="space-y-3 text-sm text-text-main">
                <li className="flex items-start gap-3">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="block text-xs font-semibold text-brand-primary">
                      {dict.addressLabel}
                    </span>
                    <p className="mt-0.5 leading-relaxed">{addressValue}</p>
                  </div>
                </li>

                {workingHoursValue ? (
                  <li className="flex items-start gap-3">
                    <Clock
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="block text-xs font-semibold text-brand-primary">
                        {dict.officeHoursLabel}
                      </span>
                      <p className="mt-0.5">{workingHoursValue}</p>
                    </div>
                  </li>
                ) : null}

                <li className="flex items-start gap-3">
                  <Phone
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="block text-xs font-semibold text-brand-primary">
                      {dict.hotlineLabel}
                    </span>
                    <p className="mt-0.5">
                      {isRealContactNumber(settings.hotline) ? settings.hotline : dict.updatingLabel}
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <MessageCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="block text-xs font-semibold text-brand-primary">
                      {dict.zaloLabel}
                    </span>
                    <p className="mt-0.5">
                      {isRealContactNumber(settings.zalo) ? settings.zalo : dict.updatingLabel}
                    </p>
                  </div>
                </li>
              </ul>

              <div className="space-y-2 rounded-xl border border-brand-primary/15 bg-surface p-4 text-xs sm:text-sm">
                <p className="font-semibold text-brand-primary">{dict.legalTitle}</p>
                <p className="text-text-main">
                  <span className="font-medium">{dict.companyNameLabel}:</span> {companyLegalName}
                </p>
                <p className="text-text-main">
                  <span className="font-medium">{dict.shortNameLabel}:</span> {companyShortName}
                </p>
                <p className="text-text-main">
                  <span className="font-medium">{dict.legalFormLabel}:</span> {legalFormValue}
                </p>
                {taxCodeValue ? (
                  <p className="text-text-main">
                    <span className="font-medium">{dict.taxCodeLabel}:</span>{' '}
                    <span className="font-mono font-semibold text-brand-primary">
                      {taxCodeValue}
                    </span>
                  </p>
                ) : null}
                {licenseValue ? (
                  <p className="text-text-main">
                    <span className="font-medium">{dict.licenseLabel}:</span> {licenseValue}
                  </p>
                ) : null}
                <p className="text-text-main">
                  <span className="font-medium">{dict.charterCapitalLabel}:</span>{' '}
                  {charterCapitalFull}
                </p>
                <p className="text-text-main">
                  <span className="font-medium">{dict.representativeLabel}:</span>{' '}
                  {CORPORATE_LEGAL_INFO.legalRepresentative}
                </p>
                <p className="text-text-main">
                  <span className="font-medium">{dict.statusLabel}:</span> {legalStatusValue}
                </p>
                <p className="text-text-main">
                  <span className="font-medium">{dict.registeredAddressLabel}:</span>{' '}
                  {registeredAddressValue}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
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
