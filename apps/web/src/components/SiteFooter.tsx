import Image from 'next/image';
import Link from 'next/link';
import { type Locale, type NavItem, SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { Footer } from '@hungphu/ui';
import { getDictionary } from '@/src/i18n/dictionaries';

interface SiteFooterProps {
  locale: Locale;
}

export function SiteFooter({ locale }: SiteFooterProps) {
  const dict = getDictionary(locale).footer;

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
        hotlineLabel={dict.hotlineLabel}
        hotlineValue={SITE_PLACEHOLDER_CONFIG.hotline}
        zaloLabel={dict.zaloLabel}
        zaloValue={SITE_PLACEHOLDER_CONFIG.zalo}
        emailLabel={dict.emailLabel}
        emailValue={SITE_PLACEHOLDER_CONFIG.email}
        addressLabel={dict.addressLabel}
        addressValue={dict.addressValue}
        navigationTitle={dict.navigationTitle}
        contactTitle={dict.contactTitle}
        navItems={dict.navItems}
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
