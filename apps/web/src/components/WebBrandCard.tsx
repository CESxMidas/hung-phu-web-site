'use client';

import Image from 'next/image';
import Link from 'next/link';
import { BrandCard, type BrandCardProps } from '@hungphu/ui';

export type WebBrandCardProps = Omit<BrandCardProps, 'renderLink' | 'renderImage'>;

function isNextImageSafeSource(url: string): boolean {
  return url.startsWith('/images/') || url.startsWith('https://res.cloudinary.com/');
}

export function WebBrandCard(props: WebBrandCardProps) {
  return (
    <BrandCard
      {...props}
      renderImage={({ src, alt, priority, sizes, className, onError }) =>
        isNextImageSafeSource(src) ? (
          <Image
            src={src}
            alt={alt}
            fill
            priority={priority}
            fetchPriority={priority ? 'high' : undefined}
            sizes={sizes}
            onError={onError}
            className={className}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            width={800}
            height={600}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            onError={onError}
            className={className}
          />
        )
      }
      renderLink={(href, className, children) => (
        <Link href={href} className={className}>
          {children}
        </Link>
      )}
    />
  );
}
