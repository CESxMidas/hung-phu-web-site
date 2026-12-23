import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { isRealContactNumber, SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { CookieBanner } from '@/src/components/CookieBanner';
import { FloatingZaloButton } from '@/src/components/FloatingZaloButton';
import { LiveContentSync } from '@/src/components/LiveContentSync';
import { MotionProvider } from '@/src/components/MotionProvider';
import { SiteFooter } from '@/src/components/SiteFooter';
import { SiteHeader } from '@/src/components/SiteHeader';
import { isSupportedLocale } from '@/src/i18n/routes';
import { fetchPublicBrands, fetchPublicSettings } from '@/src/lib/api';
import { getSiteUrl, JsonLd } from '@/src/lib/seo';

interface LocaleLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const [settings, brandsResult] = await Promise.all([
    fetchPublicSettings(),
    fetchPublicBrands(),
  ]);

  const siteUrl = getSiteUrl();
  const companyName =
    locale === 'vi'
      ? SITE_PLACEHOLDER_CONFIG.companyNameVi
      : SITE_PLACEHOLDER_CONFIG.companyNameEn;
  const organizationJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'LocalBusiness'],
    '@id': `${siteUrl}/#organization`,
    name: companyName,
    url: `${siteUrl}/${locale}`,
    logo: `${siteUrl}/images/hung-phu-logo.webp`,
    image: `${siteUrl}/images/hung-phu-urban.webp`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: locale === 'vi' ? settings.addressVi : settings.addressEn,
      addressLocality: locale === 'vi' ? 'Bến Tre' : 'Ben Tre',
      addressRegion: locale === 'vi' ? 'Bến Tre' : 'Ben Tre',
      addressCountry: 'VN',
    },
  };

  if (settings.mapUrl?.trim()) {
    organizationJsonLd.hasMap = settings.mapUrl.trim();
  }
  if (isRealContactNumber(settings.hotline)) {
    organizationJsonLd.telephone = settings.hotline.trim();
  }
  if (settings.email.trim()) {
    organizationJsonLd.email = settings.email.trim();
  }
  const sameAs = [settings.facebookUrl?.trim(), settings.hotelWebsiteUrl?.trim()].filter(
    (url): url is string => Boolean(url)
  );
  if (sameAs.length > 0) {
    organizationJsonLd.sameAs = sameAs;
  }

  return (
    <MotionProvider>
      <JsonLd data={organizationJsonLd} />
      <LiveContentSync />
      <div className="flex min-h-screen min-w-0 flex-col">
        <SiteHeader locale={locale} />
        <div className="min-w-0 flex-1">{children}</div>
        <SiteFooter
          locale={locale}
          settings={settings}
          brands={brandsResult.brands.map(({ id, slug, nameVi, nameEn }) => ({
            id,
            slug,
            nameVi,
            nameEn,
          }))}
        />
        <FloatingZaloButton locale={locale} zalo={settings.zalo} />
        <CookieBanner locale={locale} />
      </div>
    </MotionProvider>
  );
}
