import type { Locale } from '@hungphu/shared';

export const SUPPORTED_LOCALES: readonly Locale[] = ['vi', 'en'] as const;

export function isSupportedLocale(value: string): value is Locale {
  return value === 'vi' || value === 'en';
}

export function getHomePath(locale: Locale): string {
  return `/${locale}`;
}

export function getEcosystemDetailPath(locale: Locale, slug: string): string {
  return locale === 'vi' ? `/vi/he-sinh-thai/${slug}` : `/en/ecosystems/${slug}`;
}

export function getBrandDetailPath(locale: Locale, slug: string): string {
  return getEcosystemDetailPath(locale, slug);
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

  const viEcoMatch = /^\/vi\/(?:he-sinh-thai|thuong-hieu)\/([^/]+)$/.exec(clean);
  if (viEcoMatch?.[1]) {
    return getEcosystemDetailPath(targetLocale, viEcoMatch[1]);
  }

  const enEcoMatch = /^\/en\/(?:ecosystems|brands)\/([^/]+)$/.exec(clean);
  if (enEcoMatch?.[1]) {
    return getEcosystemDetailPath(targetLocale, enEcoMatch[1]);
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
