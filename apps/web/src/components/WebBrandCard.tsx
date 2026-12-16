'use client';

import Link from 'next/link';
import { BrandCard, type BrandCardProps } from '@hungphu/ui';

export type WebBrandCardProps = Omit<BrandCardProps, 'renderLink'>;

export function WebBrandCard(props: WebBrandCardProps) {
  return (
    <BrandCard
      {...props}
      renderLink={(href, className, children) => (
        <Link href={href} className={className}>
          {children}
        </Link>
      )}
    />
  );
}
