'use client';

import Image from 'next/image';
import { useState } from 'react';

const DEFAULT_FALLBACK_IMAGE = '/images/hung-phu-building.jpg';

interface SafeBrandImageProps {
  src?: string | null;
  alt: string;
  fallbackSrc?: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
  ariaHidden?: boolean;
}

function isNextImageSafeSource(url: string): boolean {
  return url.startsWith('/images/') || url.startsWith('https://res.cloudinary.com/');
}

export function SafeBrandImage({
  src,
  alt,
  fallbackSrc = DEFAULT_FALLBACK_IMAGE,
  priority = false,
  sizes = '100vw',
  className = 'object-cover',
  ariaHidden = false,
}: SafeBrandImageProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const candidateSrc = src?.trim() ? src.trim() : fallbackSrc;
  const activeSrc = failedUrl === candidateSrc ? fallbackSrc : candidateSrc;

  if (isNextImageSafeSource(activeSrc)) {
    return (
      <Image
        src={activeSrc}
        alt={ariaHidden ? '' : alt}
        aria-hidden={ariaHidden || undefined}
        fill
        priority={priority}
        fetchPriority={priority ? 'high' : undefined}
        sizes={sizes}
        onError={() => {
          if (activeSrc !== fallbackSrc) {
            setFailedUrl(candidateSrc);
          }
        }}
        className={className}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={activeSrc}
      alt={ariaHidden ? '' : alt}
      aria-hidden={ariaHidden || undefined}
      width={1200}
      height={900}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      onError={() => {
        if (activeSrc !== fallbackSrc) {
          setFailedUrl(candidateSrc);
        }
      }}
      className={`h-full w-full ${className}`}
    />
  );
}
