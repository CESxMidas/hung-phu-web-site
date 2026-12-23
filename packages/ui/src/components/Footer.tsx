'use client';

import type { ReactNode } from 'react';
import { ArrowUp, Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import {
  extractDigits,
  isRealContactNumber,
  type Locale,
  type NavItem,
} from '@hungphu/shared';

export interface FooterProps {
  locale: Locale;
  companyName: string;
  slogan: string;
  description?: string;
  logo: ReactNode;
  contactCtaLabel: string;
  contactHref: string;
  ecosystemTitle: string;
  ecosystemItems: NavItem[];
  navigationTitle: string;
  navItems: NavItem[];
  contactTitle: string;
  hotlineLabel: string;
  hotlineValue: string;
  zaloLabel: string;
  zaloValue: string;
  emailLabel: string;
  emailValue: string;
  updatingLabel: string;
  addressLabel: string;
  addressValue: string;
  mapUrl?: string | null;
  viewMapLabel: string;
  workingHoursLabel?: string;
  workingHoursValue?: string | null;
  taxCodeLabel?: string;
  taxCodeValue?: string | null;
  businessLicenseText?: string | null;
  registeredAddressLabel?: string;
  registeredAddressValue?: string | null;
  privacyHref: string;
  privacyLabel: string;
  backToTopLabel: string;
  copyrightText: string;
  renderLink?: (item: NavItem, className: string) => ReactNode;
}

function ZaloBadgeIcon() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#0068FF] text-[8px] font-extrabold tracking-tight text-white shadow-xs"
    >
      Zalo
    </span>
  );
}

export function Footer({
  companyName,
  slogan,
  description,
  logo,
  contactCtaLabel,
  contactHref,
  ecosystemTitle,
  ecosystemItems,
  navigationTitle,
  navItems,
  contactTitle,
  hotlineLabel,
  hotlineValue,
  zaloLabel,
  zaloValue,
  emailLabel,
  emailValue,
  updatingLabel,
  addressLabel,
  addressValue,
  mapUrl,
  viewMapLabel,
  workingHoursLabel,
  workingHoursValue,
  taxCodeLabel,
  taxCodeValue,
  businessLicenseText,
  registeredAddressLabel,
  registeredAddressValue,
  privacyHref,
  privacyLabel,
  backToTopLabel,
  copyrightText,
  renderLink,
}: FooterProps) {
  const hasRealHotline = isRealContactNumber(hotlineValue);
  const hasRealZalo = isRealContactNumber(zaloValue);
  const trimmedEmail = emailValue.trim();
  const trimmedMapUrl = mapUrl?.trim() ?? '';
  const trimmedTaxCode = taxCodeValue?.trim() ?? '';
  const trimmedLicense = businessLicenseText?.trim() ?? '';
  const trimmedRegAddress = registeredAddressValue?.trim() ?? '';
  const hasLegalBlock = Boolean(trimmedTaxCode || trimmedLicense || trimmedRegAddress);

  function handleBackToTop(): void {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  }

  function renderNavNode(item: NavItem, className: string) {
    if (renderLink) {
      return renderLink(item, className);
    }
    return (
      <a key={item.key} href={item.href} className={className}>
        {item.label}
      </a>
    );
  }

  const linkClass =
    'inline-flex min-h-11 items-center text-sm text-text-main/85 transition-colors hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary';

  return (
    <footer className="relative mt-auto overflow-hidden border-t border-brand-primary/15 bg-surface-soft text-text-main">
      {/* Dải nhấn 3 sắc Emerald + Xanh lá dừa + Champagne Gold tách khối Footer khỏi thân trang */}
      <div
        className="h-1.5 w-full bg-gradient-to-r from-brand-primary via-brand-accent to-brand-leaf"
        aria-hidden="true"
      />

      {/* Họa tiết bóng cây dừa Xứ Dừa tinh tế ở góc phải Footer */}
      <svg
        aria-hidden="true"
        viewBox="0 0 260 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute right-0 bottom-12 h-56 w-56 text-brand-primary/[0.06] select-none sm:h-64 sm:w-64"
      >
        <path
          d="M222 260 C210 214 198 174 182 134 C174 114 168 98 162 86"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M162 86 C126 56 84 48 38 60 C76 64 112 74 150 95"
          fill="currentColor"
        />
        <path
          d="M161 88 C122 72 74 78 26 106 C70 94 112 92 154 98"
          fill="currentColor"
        />
        <path
          d="M160 92 C128 98 94 118 68 152 C98 128 128 112 158 102"
          fill="currentColor"
        />
        <path
          d="M164 84 C154 50 134 24 106 10 C130 32 144 56 154 84"
          fill="currentColor"
        />
        <path
          d="M166 84 C174 48 192 24 222 14 C198 36 184 58 172 86"
          fill="currentColor"
        />
        <path
          d="M168 88 C200 68 230 66 258 78 C228 80 200 86 170 98"
          fill="currentColor"
        />
      </svg>

      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Cột 1: Nhận diện & CTA Liên hệ */}
        <div className="min-w-0 space-y-4 lg:col-span-4">
          <div className="flex items-center gap-3.5">
            <div className="shrink-0 rounded-xl border border-brand-primary/12 bg-surface p-1.5 shadow-xs">
              {logo}
            </div>
            <div className="min-w-0">
              <p className="break-words text-base font-bold leading-snug text-brand-primary">
                {companyName}
              </p>
              <p className="mt-0.5 text-sm font-medium text-brand-secondary">{slogan}</p>
            </div>
          </div>

          {description ? (
            <p className="max-w-sm text-sm leading-relaxed text-text-main/80">{description}</p>
          ) : null}

          {hasLegalBlock ? (
            <div className="max-w-sm space-y-1 border-t border-brand-primary/10 pt-3 text-xs leading-relaxed text-text-main/75">
              {trimmedTaxCode ? (
                <p>
                  <span className="font-semibold text-text-main">
                    {taxCodeLabel ?? 'MST'}:
                  </span>{' '}
                  {trimmedTaxCode}
                </p>
              ) : null}
              {trimmedLicense ? <p>{trimmedLicense}</p> : null}
              {trimmedRegAddress ? (
                <p>
                  {registeredAddressLabel ? (
                    <span className="font-medium text-text-main">
                      {registeredAddressLabel}:{' '}
                    </span>
                  ) : null}
                  {trimmedRegAddress}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="pt-1">
            {renderNavNode(
              { key: 'footer-cta-contact', href: contactHref, label: contactCtaLabel },
              'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-brand-primary px-5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-brand-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary'
            )}
          </div>
        </div>

        {/* Cột 2: Hệ sinh thái */}
        <div className="min-w-0 lg:col-span-3">
          <h2 className="text-sm font-bold text-brand-primary">{ecosystemTitle}</h2>
          <div className="mt-2 mb-3 h-0.5 w-8 bg-brand-accent" aria-hidden="true" />
          <ul className="space-y-0.5">
            {ecosystemItems.map((item) => (
              <li key={item.key}>{renderNavNode(item, linkClass)}</li>
            ))}
          </ul>
        </div>

        {/* Cột 3: Điều hướng */}
        <div className="min-w-0 lg:col-span-2">
          <h2 className="text-sm font-bold text-brand-primary">{navigationTitle}</h2>
          <div className="mt-2 mb-3 h-0.5 w-8 bg-brand-accent" aria-hidden="true" />
          <ul className="space-y-0.5">
            {navItems.map((item) => (
              <li key={item.key}>{renderNavNode(item, linkClass)}</li>
            ))}
          </ul>
        </div>

        {/* Cột 4: Thông tin liên hệ */}
        <div className="min-w-0 lg:col-span-3">
          <h2 className="text-sm font-bold text-brand-primary">{contactTitle}</h2>
          <div className="mt-2 mb-3 h-0.5 w-8 bg-brand-accent" aria-hidden="true" />
          <ul className="space-y-3 text-sm text-text-main/85">
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
              <div className="min-w-0">
                <span className="font-medium text-text-main">{hotlineLabel}:</span>{' '}
                {hasRealHotline ? (
                  <a
                    href={`tel:${extractDigits(hotlineValue)}`}
                    className="font-semibold text-brand-primary hover:underline"
                  >
                    {hotlineValue}
                  </a>
                ) : (
                  <span className="italic text-text-main/80">{updatingLabel}</span>
                )}
              </div>
            </li>

            <li className="flex items-start gap-2.5">
              <ZaloBadgeIcon />
              <div className="min-w-0">
                <span className="font-medium text-text-main">{zaloLabel}:</span>{' '}
                {hasRealZalo ? (
                  <a
                    href={`https://zalo.me/${extractDigits(zaloValue)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-brand-secondary hover:underline"
                  >
                    {zaloValue}
                  </a>
                ) : (
                  <span className="italic text-text-main/80">{updatingLabel}</span>
                )}
              </div>
            </li>

            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
              <div className="min-w-0 break-all">
                <span className="font-medium text-text-main">{emailLabel}:</span>{' '}
                {trimmedEmail ? (
                  <a
                    href={`mailto:${trimmedEmail}`}
                    className="font-medium text-brand-secondary hover:underline"
                  >
                    {trimmedEmail}
                  </a>
                ) : (
                  <span className="italic text-text-main/80">{updatingLabel}</span>
                )}
              </div>
            </li>

            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
              <div className="min-w-0 space-y-1">
                <p className="break-words leading-relaxed">
                  <span className="font-medium text-text-main">{addressLabel}:</span> {addressValue}
                </p>
                {trimmedMapUrl ? (
                  <a
                    href={trimmedMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1 text-xs font-semibold text-brand-secondary hover:text-brand-primary hover:underline"
                  >
                    <span>{viewMapLabel}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </li>

            {workingHoursLabel && workingHoursValue ? (
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                <span className="break-words">
                  <span className="font-medium text-text-main">{workingHoursLabel}:</span>{' '}
                  {workingHoursValue}
                </span>
              </li>
            ) : null}
          </ul>
        </div>
      </div>

      {/* Thanh đáy Copyright nền Emerald đậm nổi bật */}
      <div className="bg-brand-primary text-white/90">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 pr-20 text-xs sm:px-6 lg:px-8 lg:pr-24">
          <p>{copyrightText}</p>

          <div className="flex flex-wrap items-center gap-4">
            {renderNavNode(
              { key: 'footer-bottom-privacy', href: privacyHref, label: privacyLabel },
              'inline-flex min-h-11 items-center text-white/90 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-white'
            )}

            <button
              type="button"
              onClick={handleBackToTop}
              aria-label={backToTopLabel}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg bg-white/12 px-3 font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{backToTopLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
