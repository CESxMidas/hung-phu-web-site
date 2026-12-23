import type { Locale } from '@hungphu/shared';

export const SUPPORTED_LOCALES: readonly Locale[] = ['vi', 'en'] as const;

export function isSupportedLocale(value: string): value is Locale {
  return value === 'vi' || value === 'en';
}

export function getHomePath(locale: Locale): string {
  return `/${locale}`;
}

export function getAboutPath(locale: Locale): string {
  return locale === 'vi' ? '/vi/gioi-thieu' : '/en/about';
}

export function getEcosystemListPath(locale: Locale): string {
  return locale === 'vi' ? '/vi/he-sinh-thai' : '/en/ecosystems';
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

export function getContactPath(locale: Locale): string {
  return locale === 'vi' ? '/vi/lien-he' : '/en/contact';
}

export function getContactAnchorPath(locale: Locale): string {
  return getContactPath(locale);
}

export function getPrivacyPath(locale: Locale): string {
  return locale === 'vi' ? '/vi/chinh-sach-bao-mat' : '/en/privacy-policy';
}

export function getNewsListPath(locale: Locale): string {
  return locale === 'vi' ? '/vi/tin-tuc' : '/en/news';
}

export function getNewsDetailPath(locale: Locale, slug: string): string {
  return locale === 'vi' ? `/vi/tin-tuc/${slug}` : `/en/news/${slug}`;
}

export function getCareersPath(locale: Locale): string {
  return locale === 'vi' ? '/vi/tuyen-dung' : '/en/careers';
}

// Chuyển đổi URL giữa /vi và /en nhưng vẫn giữ nguyên đúng trang đang xem
export function switchLocalePath(pathname: string, targetLocale: Locale): string {
  const clean = pathname.replace(/\/+$/, '') || '/vi';

  if (
    clean === '/vi/he-sinh-thai' ||
    clean === '/en/ecosystems' ||
    clean === '/vi/thuong-hieu' ||
    clean === '/en/brands'
  ) {
    return getEcosystemListPath(targetLocale);
  }

  const viEcoMatch = /^\/vi\/(?:he-sinh-thai|thuong-hieu)\/([^/]+)$/.exec(clean);
  if (viEcoMatch?.[1]) {
    return getEcosystemDetailPath(targetLocale, viEcoMatch[1]);
  }

  const enEcoMatch = /^\/en\/(?:ecosystems|brands)\/([^/]+)$/.exec(clean);
  if (enEcoMatch?.[1]) {
    return getEcosystemDetailPath(targetLocale, enEcoMatch[1]);
  }

  if (clean === '/vi/gioi-thieu' || clean === '/en/about') {
    return getAboutPath(targetLocale);
  }

  if (clean === '/vi/tin-tuc' || clean === '/en/news') {
    return getNewsListPath(targetLocale);
  }

  const viNewsMatch = /^\/vi\/tin-tuc\/([^/]+)$/.exec(clean);
  if (viNewsMatch?.[1]) {
    return getNewsDetailPath(targetLocale, viNewsMatch[1]);
  }

  const enNewsMatch = /^\/en\/news\/([^/]+)$/.exec(clean);
  if (enNewsMatch?.[1]) {
    return getNewsDetailPath(targetLocale, enNewsMatch[1]);
  }

  if (clean === '/vi/chinh-sach-bao-mat' || clean === '/en/privacy-policy') {
    return getPrivacyPath(targetLocale);
  }

  if (clean === '/vi/lien-he' || clean === '/en/contact') {
    return getContactPath(targetLocale);
  }

  if (clean === '/vi/tuyen-dung' || clean === '/en/careers') {
    return getCareersPath(targetLocale);
  }

  if (clean === '/vi' || clean === '/en' || clean === '/') {
    return getHomePath(targetLocale);
  }

  const withoutLocale = clean.replace(/^\/(vi|en)(?=\/|$)/, '');
  return `/${targetLocale}${withoutLocale}`;
}
