'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { Locale, NavItem } from '@hungphu/shared';
import { Button, Header } from '@hungphu/ui';
import { getDictionary } from '@/src/i18n/dictionaries';
import { switchLocalePath } from '@/src/i18n/routes';

interface SiteHeaderProps {
  locale: Locale;
}

export function SiteHeader({ locale }: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const dict = getDictionary(locale).header;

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

  function handleLocaleChange(nextLocale: Locale): void {
    if (nextLocale === locale) {
      return;
    }
    router.push(switchLocalePath(pathname, nextLocale));
  }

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
        homeHref={`/${locale}`}
        locale={locale}
        onLocaleChange={handleLocaleChange}
        searchLabel={dict.searchLabel}
        menuToggleLabel={dict.menuToggleLabel}
        navigationAriaLabel={dict.navigationAriaLabel}
        logo={
          <span className="inline-flex items-center rounded-lg bg-surface px-2 py-1">
            <Image
              src="/images/hung-phu-logo.webp"
              alt={`${dict.brandName} - ${dict.slogan}`}
              width={44}
              height={44}
              priority
              className="h-10 w-10 object-contain"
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
            ? 'grid-rows-[1fr] border-b border-brand-accent/30 bg-surface opacity-100'
            : 'pointer-events-none grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <form
            role="search"
            action={`/${locale}#he-sinh-thai`}
            className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3"
          >
            <input
              ref={searchInputRef}
              type="search"
              name="q"
              tabIndex={searchOpen ? 0 : -1}
              placeholder={dict.searchPlaceholder}
              aria-label={dict.searchLabel}
              className="min-h-11 min-w-0 flex-1 rounded-lg border border-brand-primary/30 bg-surface-soft px-3.5 text-sm text-text-main placeholder:text-text-main/60 focus-visible:outline-2 focus-visible:outline-brand-primary"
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
