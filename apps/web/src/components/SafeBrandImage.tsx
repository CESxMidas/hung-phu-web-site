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
}: SafeBrandImageProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const candidateSrc = src?.trim() ? src.trim() : fallbackSrc;
  const activeSrc = failedUrl === candidateSrc ? fallbackSrc : candidateSrc;

  if (isNextImageSafeSource(activeSrc)) {
    return (
      <Image
        src={activeSrc}
        alt={alt}
        fill
        priority={priority}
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
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      onError={() => {
        if (activeSrc !== fallbackSrc) {
          setFailedUrl(candidateSrc);
        }
      }}
      className={`h-full w-full ${className}`}
    />
  );
}
