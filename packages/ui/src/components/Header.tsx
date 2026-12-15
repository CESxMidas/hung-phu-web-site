'use client';

import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import type { Locale, NavItem } from '@hungphu/shared';

export interface HeaderProps {
  brandName: string;
  slogan: string;
  navItems: readonly NavItem[];
  activeHref: string;
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  searchLabel: string;
  menuToggleLabel: string;
  navigationAriaLabel: string;
  logo?: ReactNode;
  onSearchClick?: () => void;
  renderLink?: (item: NavItem, className: string, isActive: boolean, onClick?: () => void) => ReactNode;
}

export function Header({
  brandName,
  slogan,
  navItems,
  activeHref,
  locale,
  onLocaleChange,
  searchLabel,
  menuToggleLabel,
  navigationAriaLabel,
  logo,
  onSearchClick,
  renderLink,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const defaultRenderLink = (
    item: NavItem,
    className: string,
    isActive: boolean,
    onClick?: () => void
  ) => (
    <a
      key={item.key}
      href={item.href}
      aria-current={isActive ? 'page' : undefined}
      className={className}
      onClick={onClick}
    >
      {item.label}
    </a>
  );

  const linkRenderer = renderLink ?? defaultRenderLink;

  return (
    <header className="sticky top-0 z-40 border-b border-brand-accent/30 bg-surface-soft/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:justify-start lg:gap-4 lg:px-8">
        {/* Logo Hưng Phú */}
        <a
          href="/"
          className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg px-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          aria-label={brandName}
        >
          {logo ?? (
            <>
              <svg
                width="40"
                height="40"
                viewBox="0 0 40 40"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <circle cx="20" cy="20" r="19" className="fill-surface stroke-brand-accent" strokeWidth="1.5" />
                <path
                  d="M20 10C17.5 13 15.5 16.5 15.5 21C15.5 24.5 17.5 27.5 20 29C22.5 27.5 24.5 24.5 24.5 21C24.5 16.5 22.5 13 20 10Z"
                  className="fill-brand-primary"
                />
                <path
                  d="M12 24C14.5 26.5 17.5 28 20 28C22.5 28 25.5 26.5 28 24"
                  className="stroke-brand-accent"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <span className="flex flex-col leading-tight">
                <span className="text-base font-bold tracking-wide text-brand-primary">
                  {brandName}
                </span>
                <span className="text-[11px] font-medium text-text-main/75">{slogan}</span>
              </span>
            </>
          )}
        </a>

        {/* Điều hướng desktop */}
        <nav
          aria-label={navigationAriaLabel}
          className="hidden min-w-0 flex-1 items-center gap-2 lg:flex xl:gap-3"
        >
          {navItems.map((item) => {
            const isActive =
              item.href === '/' ? activeHref === '/' : activeHref.startsWith(item.href);
            const className = [
              'inline-flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-wider shadow-sm transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary xl:px-4',
              isActive
                ? 'bg-brand-primary text-surface border-b-2 border-brand-accent'
                : 'bg-surface text-text-main hover:bg-brand-accent/20 hover:text-brand-primary',
            ].join(' ');

            return linkRenderer(item, className, isActive);
          })}
        </nav>

        {/* Công cụ bên phải: Tìm kiếm + VI | EN + Menu mobile */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onSearchClick}
            aria-label={searchLabel}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-surface text-text-main shadow-sm transition-colors motion-reduce:transition-none hover:bg-brand-accent/20 hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </button>

          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex items-center text-xs font-semibold tracking-wider text-text-main"
          >
            <button
              type="button"
              onClick={() => onLocaleChange('vi')}
              aria-pressed={locale === 'vi'}
              className={`min-h-11 px-2 transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary ${
                locale === 'vi' ? 'text-brand-primary underline underline-offset-4' : 'text-text-main/70 hover:text-brand-primary'
              }`}
            >
              VI
            </button>
            <span aria-hidden="true" className="text-text-main/40">
              |
            </span>
            <button
              type="button"
              onClick={() => onLocaleChange('en')}
              aria-pressed={locale === 'en'}
              className={`min-h-11 px-2 transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary ${
                locale === 'en' ? 'text-brand-primary underline underline-offset-4' : 'text-text-main/70 hover:text-brand-primary'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-primary-nav"
            aria-label={menuToggleLabel}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-surface text-text-main shadow-sm transition-colors motion-reduce:transition-none hover:bg-brand-accent/20 lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {mobileMenuOpen ? (
                <>
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </>
              ) : (
                <>
                  <path d="M4 6h16" />
                  <path d="M4 12h16" />
                  <path d="M4 18h16" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      {mobileMenuOpen && (
        <nav
          id="mobile-primary-nav"
          aria-label={navigationAriaLabel}
          className="border-t border-brand-accent/20 bg-surface-soft px-4 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-2">
            {navItems.map((item) => {
              const isActive =
                item.href === '/' ? activeHref === '/' : activeHref.startsWith(item.href);
              const className = [
                'flex min-h-11 items-center rounded-lg px-4 py-2.5 text-sm font-semibold uppercase tracking-wider shadow-sm transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary',
                isActive
                  ? 'bg-brand-primary text-surface'
                  : 'bg-surface text-text-main hover:bg-brand-accent/20 hover:text-brand-primary',
              ].join(' ');

              return linkRenderer(item, className, isActive, () => setMobileMenuOpen(false));
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
