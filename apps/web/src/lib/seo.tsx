import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const base = configured && configured.length > 0 ? configured : SITE_PLACEHOLDER_CONFIG.domain;
  return base.replace(/\/+$/, '');
}

// Chặn đóng thẻ </script> khi nhúng JSON-LD vào HTML
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

interface JsonLdProps {
  data: Record<string, unknown>;
}

export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
