import type { ReactNode } from 'react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { Locale, NavItem } from '@hungphu/shared';

export interface FooterProps {
  locale: Locale;
  companyName: string;
  slogan: string;
  description?: string;
  logo: ReactNode;
  hotlineLabel: string;
  hotlineValue: string;
  zaloLabel: string;
  zaloValue: string;
  emailLabel: string;
  emailValue: string;
  addressLabel: string;
  addressValue: string;
  navigationTitle: string;
  contactTitle: string;
  navItems: NavItem[];
  copyrightText: string;
  renderLink?: (item: NavItem, className: string) => ReactNode;
}

export function Footer({
  companyName,
  slogan,
  description,
  logo,
  hotlineLabel,
  hotlineValue,
  zaloLabel,
  zaloValue,
  emailLabel,
  emailValue,
  addressLabel,
  addressValue,
  navigationTitle,
  contactTitle,
  navItems,
  copyrightText,
  renderLink,
}: FooterProps) {
  return (
    <footer className="mt-auto border-t border-brand-primary/15 bg-surface text-text-main">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-12 lg:px-8">
        {/* Cột 1: Nhận diện thương hiệu */}
        <div className="min-w-0 space-y-4 md:col-span-5">
          <div className="flex items-center gap-3.5">
            {logo}
            <div className="min-w-0">
              <p className="break-words text-base font-bold leading-snug text-brand-primary">
                {companyName}
              </p>
              <p className="mt-0.5 text-sm font-medium text-brand-secondary">{slogan}</p>
            </div>
          </div>
          {description ? (
            <p className="max-w-sm text-sm leading-relaxed text-text-main/75">{description}</p>
          ) : null}
        </div>

        {/* Cột 2: Liên kết điều hướng */}
        <div className="min-w-0 space-y-3 md:col-span-3">
          <h2 className="text-sm font-semibold text-brand-primary">{navigationTitle}</h2>
          <ul className="space-y-1">
            {navItems.map((item) => {
              const linkClass =
                'inline-flex min-h-11 items-center text-sm text-text-main/80 transition-colors hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary';
              return (
                <li key={item.key}>
                  {renderLink ? (
                    renderLink(item, linkClass)
                  ) : (
                    <a href={item.href} className={linkClass}>
                      {item.label}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Cột 3: Thông tin liên hệ */}
        <div className="min-w-0 space-y-3 md:col-span-4">
          <h2 className="text-sm font-semibold text-brand-primary">{contactTitle}</h2>
          <ul className="space-y-2.5 text-sm text-text-main/85">
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
              <span>
                <strong className="font-medium text-text-main">{hotlineLabel}:</strong>{' '}
                {hotlineValue}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <MessageCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                aria-hidden="true"
              />
              <span>
                <strong className="font-medium text-text-main">{zaloLabel}:</strong> {zaloValue}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
              <span className="break-all">
                <strong className="font-medium text-text-main">{emailLabel}:</strong> {emailValue}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
              <span>
                <strong className="font-medium text-text-main">{addressLabel}:</strong>{' '}
                {addressValue}
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-brand-primary/10 bg-surface-soft/70">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-text-main/70 sm:px-6 lg:px-8">
          <p>{copyrightText}</p>
        </div>
      </div>
    </footer>
  );
}
