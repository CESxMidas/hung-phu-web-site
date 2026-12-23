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
  homeHref?: string;
  logo?: ReactNode;
  onSearchClick?: () => void;
  renderLink?: (
    item: NavItem,
    className: string,
    isActive: boolean,
    onClick?: () => void
  ) => ReactNode;
}

function isNavItemActive(itemHref: string, currentPath: string): boolean {
  const cleanItem = itemHref.replace(/\/+$/, '') || '/';
  const cleanCurrent = currentPath.replace(/\/+$/, '') || '/';
  if (cleanItem === '/' || cleanItem === '/vi' || cleanItem === '/en') {
    return cleanCurrent === cleanItem;
  }
  return cleanCurrent === cleanItem || cleanCurrent.startsWith(`${cleanItem}/`);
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
  homeHref,
  logo,
  onSearchClick,
  renderLink,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const resolvedHomeHref = homeHref ?? `/${locale}`;

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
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
  const closeDrawerLabel = locale === 'vi' ? 'Đóng menu điều hướng' : 'Close navigation menu';
  const languageLabel = locale === 'vi' ? 'Ngôn ngữ' : 'Language';

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-brand-accent/30 bg-surface-soft/95 backdrop-blur-sm lg:flex lg:h-[72px] lg:items-center">
        <div className="mx-auto flex w-full max-w-[1320px] items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-6 lg:justify-start lg:gap-3 lg:px-6 lg:py-0 xl:gap-4 xl:px-8">
          {/* Logo Hưng Phú */}
          <a
            href={resolvedHomeHref}
            className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2.5 rounded-lg px-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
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
                  <circle
                    cx="20"
                    cy="20"
                    r="19"
                    className="fill-surface stroke-brand-accent"
                    strokeWidth="1.5"
                  />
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
            className="hidden min-w-0 flex-1 items-center gap-1.5 lg:flex xl:gap-2.5"
          >
            {navItems.map((item) => {
              const isActive = isNavItemActive(item.href, activeHref);
              const className = [
                'inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg px-2 py-2 text-[11px] font-semibold uppercase tracking-wide shadow-sm transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary xl:px-3.5 xl:text-xs xl:tracking-wider',
                isActive
                  ? 'bg-brand-primary text-surface border-b-2 border-brand-accent'
                  : 'bg-surface text-text-main hover:bg-brand-accent/20 hover:text-brand-primary',
              ].join(' ');

              return linkRenderer(item, className, isActive);
            })}
          </nav>

          {/* Công cụ bên phải: Tìm kiếm + VI | EN + Menu mobile */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={onSearchClick}
              aria-label={searchLabel}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg bg-surface text-text-main shadow-sm transition-colors motion-reduce:transition-none hover:bg-brand-accent/20 hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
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
              aria-label={languageLabel}
              className="inline-flex items-center text-xs font-semibold tracking-wider text-text-main"
            >
              <button
                type="button"
                onClick={() => onLocaleChange('vi')}
                aria-pressed={locale === 'vi'}
                className={`min-h-11 cursor-pointer px-1.5 transition-colors motion-reduce:transition-none sm:px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary ${
                  locale === 'vi'
                    ? 'text-brand-primary underline underline-offset-4'
                    : 'text-text-main/85 hover:text-brand-primary'
                }`}
              >
                VI
              </button>
              <span aria-hidden="true" className="text-text-main/50">
                |
              </span>
              <button
                type="button"
                onClick={() => onLocaleChange('en')}
                aria-pressed={locale === 'en'}
                className={`min-h-11 cursor-pointer px-1.5 transition-colors motion-reduce:transition-none sm:px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary ${
                  locale === 'en'
                    ? 'text-brand-primary underline underline-offset-4'
                    : 'text-text-main/85 hover:text-brand-primary'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-primary-drawer"
              aria-label={menuToggleLabel}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg bg-surface text-text-main shadow-sm transition-colors motion-reduce:transition-none hover:bg-brand-accent/20 lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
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
                <path d="M4 6h16" />
                <path d="M4 12h16" />
                <path d="M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Right Slide-in Drawer (< lg) — tách khỏi <header> để fixed inset-0 phủ toàn màn hình */}
      <div
        id="mobile-primary-drawer"
        aria-hidden={!mobileMenuOpen}
        className={`fixed inset-0 z-50 transition-[visibility] duration-300 motion-reduce:transition-none lg:hidden ${
          mobileMenuOpen ? 'visible delay-0' : 'invisible pointer-events-none delay-300'
        }`}
      >
        <div
          onClick={() => setMobileMenuOpen(false)}
          className={`fixed inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 ease-out motion-reduce:transition-none ${
            mobileMenuOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <aside
          role="dialog"
          aria-modal={mobileMenuOpen}
          aria-label={navigationAriaLabel}
          className={`fixed inset-y-0 right-0 z-50 flex w-[min(86vw,340px)] flex-col border-l border-brand-primary/15 bg-surface shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
            mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between gap-3 border-b border-brand-primary/12 bg-surface-soft/80 px-4 py-3.5">
            <a
              href={resolvedHomeHref}
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2.5 rounded-lg"
            >
              {logo ?? null}
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate text-base font-bold tracking-wide text-brand-primary">
                  {brandName}
                </span>
                <span className="truncate text-[11px] font-medium text-text-main/75">{slogan}</span>
              </span>
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label={closeDrawerLabel}
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/15 bg-surface text-text-main transition-colors hover:bg-surface-soft hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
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
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>

          <nav aria-label={navigationAriaLabel} className="flex-1 overflow-y-auto px-4 py-5">
            <div className="flex flex-col gap-2.5">
              {navItems.map((item) => {
                const isActive = isNavItemActive(item.href, activeHref);
                const className = [
                  'flex min-h-12 cursor-pointer items-center rounded-xl px-4 py-3 text-sm font-semibold uppercase tracking-wider transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary',
                  isActive
                    ? 'bg-brand-primary text-surface shadow-sm'
                    : 'border border-brand-primary/10 bg-surface-soft/70 text-text-main hover:bg-brand-accent/20 hover:text-brand-primary',
                ].join(' ');

                return linkRenderer(item, className, isActive, () => setMobileMenuOpen(false));
              })}
            </div>
          </nav>

          <div className="border-t border-brand-primary/12 bg-surface-soft/60 px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-text-main/70">
                {languageLabel}
              </span>
              <div
                role="group"
                aria-label={languageLabel}
                className="inline-flex items-center gap-1 rounded-xl border border-brand-primary/15 bg-surface p-1 text-xs font-semibold"
              >
                <button
                  type="button"
                  onClick={() => {
                    onLocaleChange('vi');
                    setMobileMenuOpen(false);
                  }}
                  aria-pressed={locale === 'vi'}
                  className={`min-h-10 min-w-12 cursor-pointer rounded-lg px-3 transition-colors ${
                    locale === 'vi'
                      ? 'bg-brand-primary text-surface'
                      : 'text-text-main/75 hover:bg-surface-soft hover:text-brand-primary'
                  }`}
                >
                  VI
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLocaleChange('en');
                    setMobileMenuOpen(false);
                  }}
                  aria-pressed={locale === 'en'}
                  className={`min-h-10 min-w-12 cursor-pointer rounded-lg px-3 transition-colors ${
                    locale === 'en'
                      ? 'bg-brand-primary text-surface'
                      : 'text-text-main/75 hover:bg-surface-soft hover:text-brand-primary'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
