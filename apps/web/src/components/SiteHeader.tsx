'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import hungPhuLogo from '@hungphu/assets/images/hung-phu-logo.webp';
import type { Locale, NavItem } from '@hungphu/shared';
import { Button, Header } from '@hungphu/ui';
import { NAVIGATION_I18N } from '../i18n/navigation';

export function SiteHeader() {
  const pathname = usePathname();
  const [locale, setLocale] = useState<Locale>('vi');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const dict = NAVIGATION_I18N[locale];

  useEffect(() => {
    if (!searchOpen) return;
    searchInputRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchOpen]);

  const renderLink = (
    item: NavItem,
    className: string,
    isActive: boolean,
    onClick?: () => void
  ) => (
    <Link
      key={item.key}
      href={item.href}
      aria-current={isActive ? 'page' : undefined}
      className={className}
      onClick={onClick}
    >
      {item.label}
    </Link>
  );

  return (
    <>
      <Header
        brandName={dict.brandName}
        slogan={dict.slogan}
        navItems={dict.navItems}
        activeHref={pathname}
        locale={locale}
        onLocaleChange={setLocale}
        searchLabel={dict.searchLabel}
        menuToggleLabel={dict.menuToggleLabel}
        navigationAriaLabel={dict.navigationAriaLabel}
        logo={
          <span className="inline-flex items-center rounded-lg bg-surface px-2 py-1 shadow-sm">
            <Image
              src={hungPhuLogo}
              alt={`${dict.brandName} - ${dict.slogan}`}
              priority
              className="h-10 w-auto object-contain"
            />
          </span>
        }
        onSearchClick={() => setSearchOpen((prev) => !prev)}
        renderLink={renderLink}
      />
      <div
        aria-hidden={!searchOpen}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
          searchOpen
            ? 'grid-rows-[1fr] border-b border-brand-accent/30 bg-surface opacity-100 shadow-sm'
            : 'pointer-events-none grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <form
            role="search"
            action="/tim-kiem"
            className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3"
          >
            <input
              ref={searchInputRef}
              type="search"
              name="q"
              tabIndex={searchOpen ? 0 : -1}
              placeholder={dict.searchPlaceholder}
              aria-label={dict.searchLabel}
              className="min-h-11 flex-1 rounded-lg border border-brand-primary/30 bg-surface-soft px-3.5 text-sm text-text-main placeholder:text-text-main/60 focus-visible:outline-2 focus-visible:outline-brand-primary"
            />
            <Button type="submit" variant="primary" tabIndex={searchOpen ? 0 : -1}>
              {dict.searchSubmitLabel}
            </Button>
          </form>
        </div>
      </div>
    </>
  );
}
