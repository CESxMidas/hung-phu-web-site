'use client';

import Autoplay from 'embla-carousel-autoplay';
import useEmblaCarousel from 'embla-carousel-react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import {
  type FocusEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { type Banner, isSafeHref, type Locale } from '@hungphu/shared';
import { SafeBrandImage } from '@/src/components/SafeBrandImage';
import { getDictionary } from '@/src/i18n/dictionaries';
import { localizeInternalHref } from '@/src/i18n/localize-href';
import { getContactPath, getEcosystemAnchorPath } from '@/src/i18n/routes';

interface HomeHeroSliderProps {
  locale: Locale;
  banners: Banner[];
}

const FALLBACK_HERO_IMAGE = '/images/hung-phu-urban.webp';

function subscribeReducedMotion(onChange: () => void): () => void {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function renderBannerLink(
  href: string,
  locale: Locale,
  openInNewTab: boolean,
  className: string,
  children: ReactNode,
  ariaLabel?: string
) {
  if (!isSafeHref(href)) {
    return null;
  }
  const resolvedHref = localizeInternalHref(href, locale);
  const isExternal = /^https?:\/\//i.test(resolvedHref);

  if (openInNewTab || isExternal) {
    return (
      <a
        href={resolvedHref}
        target={openInNewTab ? '_blank' : undefined}
        rel={openInNewTab ? 'noopener noreferrer' : undefined}
        aria-label={ariaLabel}
        className={className}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={resolvedHref} aria-label={ariaLabel} className={className}>
      {children}
    </Link>
  );
}

function ResponsiveBannerImage({
  desktopSrc,
  mobileSrc,
  alt,
  priority,
  containDesktopFallbackOnMobile = false,
  containOnDesktop = false,
  decorativeBackdrop = false,
}: {
  desktopSrc: string;
  mobileSrc: string;
  alt: string;
  priority: boolean;
  containDesktopFallbackOnMobile?: boolean;
  containOnDesktop?: boolean;
  decorativeBackdrop?: boolean;
}) {
  const backdropClass = 'scale-110 object-cover opacity-75 blur-2xl saturate-125';

  if (mobileSrc) {
    return (
      <>
        <div className="absolute inset-0 hidden md:block">
          <SafeBrandImage
            src={desktopSrc}
            fallbackSrc={FALLBACK_HERO_IMAGE}
            alt={alt}
            priority={decorativeBackdrop ? false : priority}
            sizes="100vw"
            ariaHidden={decorativeBackdrop}
            className={
              decorativeBackdrop
                ? backdropClass
                : containOnDesktop
                  ? 'object-contain drop-shadow-[0_24px_48px_rgba(0,0,0,0.45)]'
                  : 'object-cover'
            }
          />
        </div>
        <div className="absolute inset-0 md:hidden">
          <SafeBrandImage
            src={mobileSrc}
            fallbackSrc={FALLBACK_HERO_IMAGE}
            alt={alt}
            priority={decorativeBackdrop ? false : priority}
            sizes="100vw"
            ariaHidden={decorativeBackdrop}
            className={decorativeBackdrop ? backdropClass : 'object-cover'}
          />
        </div>
      </>
    );
  }

  return (
    <SafeBrandImage
      src={desktopSrc}
      fallbackSrc={FALLBACK_HERO_IMAGE}
      alt={alt}
      priority={decorativeBackdrop ? false : priority}
      sizes="100vw"
      ariaHidden={decorativeBackdrop}
      className={
        decorativeBackdrop
          ? backdropClass
          : containDesktopFallbackOnMobile || containOnDesktop
            ? 'object-contain drop-shadow-[0_24px_48px_rgba(0,0,0,0.45)]'
            : 'object-cover'
      }
    />
  );
}

export function HomeHeroSlider({ locale, banners }: HomeHeroSliderProps) {
  const dict = getDictionary(locale).hero;
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const hasMultiple = banners.length >= 2;

  const autoplayPlugin = useMemo(
    () =>
      hasMultiple && !prefersReducedMotion
        ? Autoplay({
            delay: 5000,
            stopOnMouseEnter: true,
            stopOnInteraction: false,
          })
        : null,
    [hasMultiple, prefersReducedMotion]
  );

  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: hasMultiple },
    autoplayPlugin ? [autoplayPlugin] : []
  );

  const resetAutoplay = useCallback(() => {
    const autoplay = emblaApi?.plugins()?.autoplay as
      | { reset?: () => void }
      | undefined;
    autoplay?.reset?.();
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) {
      return;
    }

    const onSelect = () => {
      setSelectedIndex(emblaApi.selectedScrollSnap());
    };

    emblaApi.on('select', onSelect);
    emblaApi.on('pointerUp', resetAutoplay);
    onSelect();

    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('pointerUp', resetAutoplay);
    };
  }, [emblaApi, resetAutoplay]);

  useEffect(() => {
    emblaApi?.reInit();
  }, [banners, emblaApi]);

  const scrollPrev = useCallback(() => {
    emblaApi?.scrollPrev();
    resetAutoplay();
  }, [emblaApi, resetAutoplay]);

  const scrollNext = useCallback(() => {
    emblaApi?.scrollNext();
    resetAutoplay();
  }, [emblaApi, resetAutoplay]);

  const scrollTo = useCallback(
    (index: number) => {
      emblaApi?.scrollTo(index);
      resetAutoplay();
    },
    [emblaApi, resetAutoplay]
  );

  const handleCarouselFocus = useCallback(() => {
    const autoplay = emblaApi?.plugins()?.autoplay as
      | { stop?: () => void }
      | undefined;
    autoplay?.stop?.();
  }, [emblaApi]);

  const handleCarouselBlur = useCallback(
    (event: FocusEvent<HTMLElement>) => {
      if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
        return;
      }
      if (prefersReducedMotion) {
        return;
      }
      const autoplay = emblaApi?.plugins()?.autoplay as
        | { play?: () => void }
        | undefined;
      autoplay?.play?.();
    },
    [emblaApi, prefersReducedMotion]
  );

  // Fallback an toàn khi chưa có banner nào hoặc API đang tạm ngưng
  if (banners.length === 0) {
    return (
      <section className="relative overflow-hidden bg-brand-primary lg:h-[calc(100svh-var(--site-header-height))] lg:min-h-[500px] lg:max-h-[900px]">
        <div className="relative min-h-[460px] w-full sm:min-h-[540px] lg:h-full lg:min-h-0">
          <Image
            src={FALLBACK_HERO_IMAGE}
            alt={dict.imageAlt}
            fill
            priority
            fetchPriority="high"
            sizes="100vw"
            className="object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-brand-primary/90 via-brand-primary/65 to-brand-primary/35"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto flex min-h-[460px] w-full max-w-7xl flex-col justify-end px-4 py-12 sm:min-h-[540px] sm:px-6 sm:py-16 lg:h-full lg:min-h-0 lg:px-8 lg:py-12 xl:py-16">
            <div className="max-w-2xl">
              <span className="inline-flex items-center rounded-full bg-brand-accent px-3.5 py-1 text-xs font-semibold text-brand-primary">
                {dict.badge}
              </span>
              <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                {dict.title}
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
                {dict.subtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={getEcosystemAnchorPath(locale)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-accent px-6 py-2.5 text-sm font-semibold text-brand-primary transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>{dict.primaryCta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href={getContactPath(locale)}
                  className="hidden min-h-11 items-center rounded-lg border border-white/40 bg-white/15 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:inline-flex"
                >
                  {dict.secondaryCta}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const firstBanner = banners[0];
  const firstBannerTitle =
    firstBanner && (locale === 'vi' ? firstBanner.titleVi : firstBanner.titleEn);
  const firstIsImageOnly = firstBanner?.displayMode === 'IMAGE_ONLY';

  const prevLabel = locale === 'vi' ? 'Banner trước' : 'Previous slide';
  const nextLabel = locale === 'vi' ? 'Banner tiếp theo' : 'Next slide';
  const sliderAriaLabel = locale === 'vi' ? 'Slider nổi bật Trang chủ' : 'Homepage Hero Slider';

  return (
    <section
      aria-roledescription="carousel"
      aria-label={sliderAriaLabel}
      onFocus={handleCarouselFocus}
      onBlur={handleCarouselBlur}
      className="relative overflow-hidden bg-surface-soft lg:h-[calc(100svh-var(--site-header-height))] lg:min-h-[500px] lg:max-h-[900px]"
    >
      {/* Bảo đảm luôn có đúng 1 thẻ h1 duy nhất khi slide đầu tiên dùng chế độ IMAGE_ONLY */}
      {firstIsImageOnly && firstBannerTitle ? (
        <h1 className="sr-only">{firstBannerTitle}</h1>
      ) : null}

      <div ref={emblaRef} className="overflow-hidden lg:h-full">
        <div className="flex items-stretch lg:h-full">
          {banners.map((banner, index) => {
            const title = locale === 'vi' ? banner.titleVi : banner.titleEn;
            const desktopSrc =
              locale === 'en'
                ? banner.imageUrlEn?.trim() || banner.imageUrlVi
                : banner.imageUrlVi;
            const mobileSrc =
              locale === 'en'
                ? banner.mobileImageUrlEn?.trim() || banner.mobileImageUrlVi?.trim() || ''
                : banner.mobileImageUrlVi?.trim() || '';

            if (banner.displayMode === 'IMAGE_ONLY') {
              const imageContent = (
                <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-brand-primary">
                  {/* Lớp nền mờ đồng tông lấp đầy khoảng trống nếu ảnh poster lệch tỉ lệ 16:9 / 4:3 */}
                  <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                    <ResponsiveBannerImage
                      desktopSrc={desktopSrc}
                      mobileSrc={mobileSrc}
                      alt=""
                      priority={false}
                      decorativeBackdrop
                    />
                    <div className="absolute inset-0 bg-brand-primary/45" />
                  </div>

                  <div className="relative z-10 aspect-[4/3] w-full md:aspect-video lg:aspect-auto lg:h-full">
                    <ResponsiveBannerImage
                      desktopSrc={desktopSrc}
                      mobileSrc={mobileSrc}
                      alt={title}
                      priority={index === 0}
                      containOnDesktop
                      containDesktopFallbackOnMobile={!mobileSrc}
                    />
                  </div>
                </div>
              );

              return (
                <div key={banner.id} className="min-w-0 flex-[0_0_100%] bg-surface-soft lg:h-full">
                  {banner.ctaHref?.trim() && isSafeHref(banner.ctaHref) ? (
                    renderBannerLink(
                      banner.ctaHref,
                      locale,
                      banner.openInNewTab,
                      'block h-full w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
                      imageContent,
                      title
                    )
                  ) : (
                    imageContent
                  )}
                </div>
              );
            }

            const badge = (locale === 'vi' ? banner.badgeVi : banner.badgeEn)?.trim() ?? '';
            const subtitle = (locale === 'vi' ? banner.subtitleVi : banner.subtitleEn)?.trim() ?? '';
            const primaryLabel =
              (locale === 'vi' ? banner.ctaLabelVi : banner.ctaLabelEn)?.trim() ?? '';
            const primaryHref = banner.ctaHref?.trim() ?? '';
            const secondaryLabel =
              (locale === 'vi' ? banner.secondaryCtaLabelVi : banner.secondaryCtaLabelEn)?.trim() ??
              '';
            const secondaryHref = banner.secondaryCtaHref?.trim() ?? '';
            const isCenter = banner.textAlign === 'CENTER';
            const isPrimaryHeading = index === 0 && !firstIsImageOnly;

            return (
              <div key={banner.id} className="min-w-0 flex-[0_0_100%] bg-surface-soft lg:h-full">
                <div className="relative h-full min-h-[460px] w-full sm:min-h-[540px] lg:min-h-0">
                  <ResponsiveBannerImage
                    desktopSrc={desktopSrc}
                    mobileSrc={mobileSrc}
                    alt={title}
                    priority={index === 0}
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-brand-primary/90 via-brand-primary/65 to-brand-primary/35"
                    aria-hidden="true"
                  />

                  <div
                    className={`relative z-10 mx-auto flex h-full min-h-[460px] w-full max-w-7xl flex-col justify-end py-14 sm:min-h-[540px] sm:py-16 lg:min-h-0 lg:py-12 xl:py-16 ${
                      hasMultiple
                        ? 'px-4 pb-16 sm:px-18 lg:px-20 lg:pb-16 2xl:px-8'
                        : 'px-4 sm:px-6 lg:px-8'
                    } ${
                      isCenter ? 'items-center text-center' : 'items-start text-left'
                    }`}
                  >
                    <div className={`max-w-2xl ${isCenter ? 'mx-auto' : ''}`}>
                      {badge ? (
                        <span className="inline-flex items-center rounded-full bg-brand-accent px-3.5 py-1 text-xs font-semibold text-brand-primary">
                          {badge}
                        </span>
                      ) : null}

                      {isPrimaryHeading ? (
                        <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                          {title}
                        </h1>
                      ) : (
                        <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                          {title}
                        </h2>
                      )}

                      {subtitle ? (
                        <p
                          className={`mt-4 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base ${
                            isCenter ? 'mx-auto' : ''
                          }`}
                        >
                          {subtitle}
                        </p>
                      ) : null}

                      {primaryLabel || secondaryLabel ? (
                        <div
                          className={`mt-7 flex flex-wrap items-center gap-3 ${
                            isCenter ? 'justify-center' : 'justify-start'
                          }`}
                        >
                          {primaryLabel && primaryHref && isSafeHref(primaryHref)
                            ? renderBannerLink(
                                primaryHref,
                                locale,
                                banner.openInNewTab,
                                'inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-accent px-6 py-2.5 text-sm font-semibold text-brand-primary transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
                                <>
                                  <span>{primaryLabel}</span>
                                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </>
                              )
                            : null}

                          {secondaryLabel && secondaryHref && isSafeHref(secondaryHref)
                            ? renderBannerLink(
                                secondaryHref,
                                locale,
                                banner.openInNewTab,
                                'hidden min-h-11 items-center rounded-lg border border-white/40 bg-white/15 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:inline-flex',
                                secondaryLabel
                              )
                            : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {hasMultiple ? (
        <>
          <button
            type="button"
            onClick={scrollPrev}
            aria-label={prevLabel}
            className="absolute top-1/2 left-2 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs transition-colors hover:bg-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:left-4 sm:inline-flex"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={scrollNext}
            aria-label={nextLabel}
            className="absolute top-1/2 right-2 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs transition-colors hover:bg-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-4 sm:inline-flex"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="absolute right-0 bottom-2 left-0 z-20 flex items-center justify-center gap-1">
            {banners.map((banner, index) => {
              const active = index === selectedIndex;
              return (
                <button
                  key={banner.id}
                  type="button"
                  onClick={() => scrollTo(index)}
                  aria-label={
                    locale === 'vi'
                      ? `Chuyển tới banner ${index + 1}`
                      : `Go to slide ${index + 1}`
                  }
                  aria-current={active ? 'true' : undefined}
                  className="inline-flex h-11 min-w-11 cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-white"
                >
                  <span
                    className={`block h-2 rounded-full transition-all ${
                      active ? 'w-7 bg-brand-accent' : 'w-2.5 bg-white/60 hover:bg-white'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </>
      ) : null}
    </section>
  );
}
