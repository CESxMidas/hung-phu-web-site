import type { Locale } from '@hungphu/shared';

export const SUPPORTED_LOCALES: readonly Locale[] = ['vi', 'en'] as const;

export function isSupportedLocale(value: string): value is Locale {
  return value === 'vi' || value === 'en';
}

export function getHomePath(locale: Locale): string {
  return `/${locale}`;
}

export function getBrandDetailPath(locale: Locale, slug: string): string {
  return locale === 'vi' ? `/vi/thuong-hieu/${slug}` : `/en/brands/${slug}`;
}

export function getEcosystemAnchorPath(locale: Locale): string {
  return `/${locale}#he-sinh-thai`;
}

export function getContactAnchorPath(locale: Locale): string {
  return `/${locale}#lien-he`;
}

export function getPrivacyPath(locale: Locale): string {
  return locale === 'vi' ? '/vi/chinh-sach-bao-mat' : '/en/privacy-policy';
}

// Chuyển đổi URL giữa /vi và /en nhưng vẫn giữ nguyên đúng trang đang xem
export function switchLocalePath(pathname: string, targetLocale: Locale): string {
  const clean = pathname.replace(/\/+$/, '') || '/vi';

  const viBrandMatch = /^\/vi\/thuong-hieu\/([^/]+)$/.exec(clean);
  if (viBrandMatch?.[1]) {
    return getBrandDetailPath(targetLocale, viBrandMatch[1]);
  }

  const enBrandMatch = /^\/en\/brands\/([^/]+)$/.exec(clean);
  if (enBrandMatch?.[1]) {
    return getBrandDetailPath(targetLocale, enBrandMatch[1]);
  }

  if (clean === '/vi/chinh-sach-bao-mat' || clean === '/en/privacy-policy') {
    return getPrivacyPath(targetLocale);
  }

  if (clean === '/vi' || clean === '/en' || clean === '/') {
    return getHomePath(targetLocale);
  }

  const withoutLocale = clean.replace(/^\/(vi|en)(?=\/|$)/, '');
  return `/${targetLocale}${withoutLocale}`;
}
