'use client';

import type { ReactNode } from 'react';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';

export interface BrandCardImageProps {
  src: string;
  alt: string;
  priority: boolean;
  sizes: string;
  className: string;
  onError: () => void;
}

export interface BrandCardProps {
  name: string;
  description: string;
  href: string;
  ctaLabel: string;
  imageUrl?: string | null;
  fallbackImageUrl?: string;
  statusBadge?: string;
  priority?: boolean;
  headingLevel?: 'h2' | 'h3';
  renderImage?: (props: BrandCardImageProps) => ReactNode;
  renderLink?: (href: string, className: string, children: ReactNode) => ReactNode;
}

const DEFAULT_FALLBACK_IMAGE = '/images/hung-phu-building.jpg';

export function BrandCard({
  name,
  description,
  href,
  ctaLabel,
  imageUrl,
  fallbackImageUrl = DEFAULT_FALLBACK_IMAGE,
  statusBadge,
  priority = false,
  headingLevel = 'h3',
  renderImage,
  renderLink,
}: BrandCardProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const candidateSrc = imageUrl?.trim() ? imageUrl.trim() : fallbackImageUrl;
  const activeSrc = failedSrc === candidateSrc ? fallbackImageUrl : candidateSrc;

  const handleImageError = () => {
    if (activeSrc !== fallbackImageUrl) {
      setFailedSrc(candidateSrc);
    }
  };

  const imageClassName =
    'h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none';

  const ctaClassName =
    'mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-primary transition-colors group-hover:text-brand-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary';

  const ctaContent = (
    <>
      <span>{ctaLabel}</span>
      <ArrowRight
        className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
        aria-hidden="true"
      />
    </>
  );

  const HeadingTag = headingLevel;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-brand-primary/12 bg-surface transition-colors hover:border-brand-primary/35">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-soft">
        {renderImage ? (
          renderImage({
            src: activeSrc,
            alt: name,
            priority,
            sizes: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw',
            className: imageClassName,
            onError: handleImageError,
          })
        ) : (
          <img
            src={activeSrc}
            alt={name}
            width={800}
            height={600}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            onError={handleImageError}
            className={imageClassName}
          />
        )}
        {statusBadge ? (
          <span className="absolute left-3 top-3 inline-flex items-center rounded-full bg-brand-accent px-3 py-1 text-xs font-semibold text-brand-primary shadow-sm">
            {statusBadge}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <HeadingTag className="text-lg font-bold leading-snug text-brand-primary">
            {name}
          </HeadingTag>
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-text-main/80">
            {description}
          </p>
        </div>

        <div>
          {renderLink ? (
            renderLink(href, ctaClassName, ctaContent)
          ) : (
            <a href={href} className={ctaClassName}>
              {ctaContent}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
