'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  type Brand,
  type Locale,
  type NavItem,
  type SiteSettings,
} from '@hungphu/shared';
import { Footer } from '@hungphu/ui';
import { getDictionary } from '@/src/i18n/dictionaries';
import {
  getContactPath,
  getEcosystemDetailPath,
  getEcosystemListPath,
  getPrivacyPath,
} from '@/src/i18n/routes';

interface SiteFooterProps {
  locale: Locale;
  settings: SiteSettings;
  brands: Pick<Brand, 'id' | 'slug' | 'nameVi' | 'nameEn'>[];
}

export function SiteFooter({ locale, settings, brands }: SiteFooterProps) {
  const dict = getDictionary(locale).footer;

  const ecosystemItems: NavItem[] =
    brands.length > 0
      ? brands.map((brand) => ({
          key: brand.id,
          href: getEcosystemDetailPath(locale, brand.slug),
          label: locale === 'vi' ? brand.nameVi : brand.nameEn,
        }))
      : [
          {
            key: 'ecosystem-all',
            href: getEcosystemListPath(locale),
            label: dict.ecosystemTitle,
          },
        ];

  const addressValue = locale === 'vi' ? settings.addressVi : settings.addressEn;
  const workingHoursValue =
    locale === 'vi' ? settings.workingHoursVi : settings.workingHoursEn;
  const businessLicenseText =
    locale === 'vi' ? settings.businessLicenseVi : settings.businessLicenseEn;
  const regAddressValue =
    (locale === 'vi' ? settings.registeredAddressVi : settings.registeredAddressEn)?.trim() ?? '';

  return (
    <div id="lien-he">
      <Footer
        locale={locale}
        companyName={dict.companyName}
        slogan={dict.slogan}
        description={dict.description}
        logo={
          <Image
            src="/images/hung-phu-logo.webp"
            alt={dict.companyName}
            width={56}
            height={56}
            className="h-14 w-14 shrink-0 object-contain"
          />
        }
        contactCtaLabel={dict.contactCtaLabel}
        contactHref={getContactPath(locale)}
        ecosystemTitle={dict.ecosystemTitle}
        ecosystemItems={ecosystemItems}
        navigationTitle={dict.navigationTitle}
        navItems={dict.navItems}
        contactTitle={dict.contactTitle}
        hotlineLabel={dict.hotlineLabel}
        hotlineValue={settings.hotline}
        zaloLabel={dict.zaloLabel}
        zaloValue={settings.zalo}
        emailLabel={dict.emailLabel}
        emailValue={settings.email}
        updatingLabel={dict.updatingLabel}
        addressLabel={dict.addressLabel}
        addressValue={addressValue}
        mapUrl={settings.mapUrl}
        viewMapLabel={dict.viewMapLabel}
        workingHoursLabel={dict.hoursLabel}
        workingHoursValue={workingHoursValue}
        taxCodeLabel={dict.taxCodeLabel}
        taxCodeValue={settings.taxCode}
        businessLicenseText={businessLicenseText}
        registeredAddressLabel={dict.registeredAddressLabel}
        registeredAddressValue={
          regAddressValue && regAddressValue !== addressValue ? regAddressValue : null
        }
        privacyHref={getPrivacyPath(locale)}
        privacyLabel={dict.privacyLabel}
        backToTopLabel={dict.backToTopLabel}
        copyrightText={dict.copyrightText}
        renderLink={(item: NavItem, className: string) => (
          <Link key={item.key} href={item.href} className={className}>
            {item.label}
          </Link>
        )}
      />
    </div>
  );
}
