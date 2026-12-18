import type { Locale } from '@hungphu/shared';
import { switchLocalePath } from './routes';

/**
 * Chuẩn hóa đường dẫn nội bộ của CTA banner theo ngôn ngữ khách đang xem.
 * Giữ nguyên URL ngoài, mailto:, tel:, query-only (?...), hash-only (#...) và //protocol-relative.
 */
export function localizeInternalHref(href: string, locale: Locale): string {
  const trimmed = href.trim();
  if (!trimmed) {
    return trimmed;
  }

  if (
    trimmed.startsWith('?') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('//') ||
    !trimmed.startsWith('/')
  ) {
    return trimmed;
  }

  const hashIndex = trimmed.indexOf('#');
  const beforeHash = hashIndex >= 0 ? trimmed.slice(0, hashIndex) : trimmed;
  const hash = hashIndex >= 0 ? trimmed.slice(hashIndex) : '';

  const queryIndex = beforeHash.indexOf('?');
  const rawPathname = queryIndex >= 0 ? beforeHash.slice(0, queryIndex) : beforeHash;
  const search = queryIndex >= 0 ? beforeHash.slice(queryIndex) : '';

  const cleanPathname =
    rawPathname === '/' ? '/' : rawPathname.replace(/\/+$/, '') || '/';

  if (cleanPathname === '/' || /^\/(?:vi|en)(?:\/|$)/.test(cleanPathname)) {
    return `${switchLocalePath(cleanPathname, locale)}${search}${hash}`;
  }

  const fallback = `/${locale}${cleanPathname}`;
  const viaVi = switchLocalePath(`/vi${cleanPathname}`, locale);
  if (viaVi !== fallback) {
    return `${viaVi}${search}${hash}`;
  }

  const viaEn = switchLocalePath(`/en${cleanPathname}`, locale);
  if (viaEn !== fallback) {
    return `${viaEn}${search}${hash}`;
  }

  return `${fallback}${search}${hash}`;
}
