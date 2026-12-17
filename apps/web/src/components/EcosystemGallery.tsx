'use client';

import Autoplay from 'embla-carousel-autoplay';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { Locale } from '@hungphu/shared';
import { SafeBrandImage } from '@/src/components/SafeBrandImage';

interface EcosystemGalleryProps {
  images: string[];
  altPrefix: string;
  locale: Locale;
}

function subscribeReducedMotion(onChange: () => void): () => void {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function EcosystemGallery({ images, altPrefix, locale }: EcosystemGalleryProps) {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const autoplayPlugin = useMemo(
    () =>
      prefersReducedMotion
        ? null
        : Autoplay({
            delay: 3500,
            stopOnMouseEnter: true,
            stopOnInteraction: false,
          }),
    [prefersReducedMotion]
  );

  const [mainRef, mainApi] = useEmblaCarousel(
    { loop: true },
    autoplayPlugin ? [autoplayPlugin] : []
  );

  const [thumbsRef, thumbsApi] = useEmblaCarousel({
    containScroll: 'keepSnaps',
    dragFree: true,
  });

  const resetAutoplay = useCallback(() => {
    const autoplay = mainApi?.plugins()?.autoplay as
      | { reset?: () => void }
      | undefined;
    autoplay?.reset?.();
  }, [mainApi]);

  const onMainSelect = useCallback(() => {
    if (!mainApi) {
      return;
    }
    const index = mainApi.selectedScrollSnap();
    setSelectedIndex(index);
    thumbsApi?.scrollTo(index);
  }, [mainApi, thumbsApi]);

  useEffect(() => {
    if (!mainApi) {
      return;
    }
    mainApi.on('select', onMainSelect);
    mainApi.on('reInit', onMainSelect);
    return () => {
      mainApi.off('select', onMainSelect);
      mainApi.off('reInit', onMainSelect);
    };
  }, [mainApi, onMainSelect]);

  // Tạm dừng autoplay khi Lightbox đang mở, bật lại khi đóng nếu không bật reduced-motion
  useEffect(() => {
    const autoplay = mainApi?.plugins()?.autoplay as
      | { stop?: () => void; play?: () => void }
      | undefined;
    if (!autoplay) {
      return;
    }
    if (lightboxOpen) {
      autoplay.stop?.();
    } else if (!prefersReducedMotion) {
      autoplay.play?.();
    }
  }, [lightboxOpen, mainApi, prefersReducedMotion]);

  const handleSelectIndex = useCallback(
    (index: number) => {
      mainApi?.scrollTo(index);
      resetAutoplay();
    },
    [mainApi, resetAutoplay]
  );

  const handlePrev = useCallback(() => {
    mainApi?.scrollPrev();
    resetAutoplay();
  }, [mainApi, resetAutoplay]);

  const handleNext = useCallback(() => {
    mainApi?.scrollNext();
    resetAutoplay();
  }, [mainApi, resetAutoplay]);

  useEffect(() => {
    if (!lightboxOpen) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        setLightboxOpen(false);
      } else if (event.key === 'ArrowLeft') {
        handlePrev();
      } else if (event.key === 'ArrowRight') {
        handleNext();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen, handlePrev, handleNext]);

  // Chỉ có 1 ảnh: hiển thị ảnh đơn gọn, không nút chuyển hay thumbnail
  if (images.length <= 1) {
    return (
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-soft">
        <SafeBrandImage
          src={images[0]}
          alt={altPrefix}
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
        />
      </div>
    );
  }

  const prevLabel = locale === 'vi' ? 'Ảnh trước' : 'Previous image';
  const nextLabel = locale === 'vi' ? 'Ảnh tiếp theo' : 'Next image';
  const openLightboxLabel = locale === 'vi' ? 'Phóng to ảnh' : 'View full image';
  const closeLightboxLabel = locale === 'vi' ? 'Đóng ảnh phóng to' : 'Close gallery';
  const activeSrc = images[selectedIndex] ?? images[0];

  return (
    <div className="w-full min-w-0 space-y-3">
      {/* Khung ảnh chính (Embla) */}
      <div className="group relative overflow-hidden rounded-xl bg-surface-soft">
        <div ref={mainRef} className="overflow-hidden">
          <div className="flex">
            {images.map((src, idx) => (
              <div
                key={`${src}-${idx}`}
                className="relative aspect-[4/3] min-w-0 flex-[0_0_100%]"
              >
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={`${openLightboxLabel} (${idx + 1}/${images.length})`}
                  className="relative block h-full w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                >
                  <SafeBrandImage
                    src={src}
                    alt={`${altPrefix} - ${idx + 1}`}
                    priority={idx === 0}
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </button>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            handlePrev();
          }}
          aria-label={prevLabel}
          className="absolute left-3 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white shadow-sm backdrop-blur-xs transition-colors hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-white"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            handleNext();
          }}
          aria-label={nextLabel}
          className="absolute right-3 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white shadow-sm backdrop-blur-xs transition-colors hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-white"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="pointer-events-none absolute right-3 bottom-3 z-10 flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
          <Expand className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {selectedIndex + 1} / {images.length}
          </span>
        </div>
      </div>

      {/* Dải ảnh con dạng slide đồng bộ với Ảnh chính */}
      <div ref={thumbsRef} className="overflow-hidden">
        <div className="flex gap-2.5">
          {images.map((src, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <button
                key={`thumb-${src}-${idx}`}
                type="button"
                onClick={() => handleSelectIndex(idx)}
                aria-label={`${altPrefix} ${idx + 1}`}
                aria-current={isSelected ? 'true' : undefined}
                className={`relative aspect-[4/3] w-20 shrink-0 cursor-pointer overflow-hidden rounded-lg bg-surface-soft transition-all sm:w-24 ${
                  isSelected
                    ? 'border-2 border-brand-primary opacity-100 ring-2 ring-brand-accent/70'
                    : 'border border-brand-primary/15 opacity-70 hover:opacity-100'
                }`}
              >
                <SafeBrandImage
                  src={src}
                  alt={`${altPrefix} - ${idx + 1}`}
                  sizes="96px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Lightbox phóng to */}
      {lightboxOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label={closeLightboxLabel}
            className="absolute right-4 top-4 z-20 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              handlePrev();
            }}
            aria-label={prevLabel}
            className="absolute left-3 top-1/2 z-20 inline-flex h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 sm:left-6"
          >
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </button>

          <div
            onClick={(event) => event.stopPropagation()}
            className="relative aspect-[4/3] w-full max-w-5xl overflow-hidden rounded-xl bg-black"
          >
            <SafeBrandImage
              src={activeSrc}
              alt={`${altPrefix} - ${selectedIndex + 1}`}
              priority
              sizes="100vw"
              className="object-contain"
            />
          </div>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              handleNext();
            }}
            aria-label={nextLabel}
            className="absolute right-3 top-1/2 z-20 inline-flex h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 sm:right-6"
          >
            <ChevronRight className="h-6 w-6" aria-hidden="true" />
          </button>

          <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-4 py-1.5 text-xs font-semibold text-white">
            {selectedIndex + 1} / {images.length}
          </div>
        </div>
      ) : null}
    </div>
  );
}
